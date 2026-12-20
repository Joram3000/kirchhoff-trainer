<script lang="ts">
  import { CATEGORIES, NETA_CATEGORIES } from './lib/categories';
  import { PERIODS, periodFromHash } from './lib/periods';
  import { generators } from './lib/generators';
  import { statsStore } from './lib/stores/stats.svelte';
  import { examStore } from './lib/stores/exams.svelte';
  import { EXAMS } from './lib/exams';
  import { HOMEWORK_A } from './lib/exams/huiswerkA';
  import { parseAnswer, isWithinTolerance } from './lib/utils/answer';
  import { fmt } from './lib/utils/format';
  import type { CategoryId, PeriodId, Problem, View } from './lib/types';

  import PeriodSwitch from './lib/components/ui/PeriodSwitch.svelte';
  import AppHeader from './lib/components/ui/AppHeader.svelte';
  import CategoryTabs from './lib/components/ui/CategoryTabs.svelte';
  import LawLegend from './lib/components/ui/LawLegend.svelte';
  import CircuitCard from './lib/components/ui/CircuitCard.svelte';
  import QuestionCard from './lib/components/ui/QuestionCard.svelte';
  import TheoryDrawer from './lib/components/ui/TheoryDrawer.svelte';
  import ExamView from './lib/components/exam/ExamView.svelte';
  import LabView from './lib/components/lab/LabView.svelte';
  import BucketLab from './lib/components/lab/BucketLab.svelte';
  import Scratchpad from './lib/components/ui/Scratchpad.svelte';
  import AppFooter from './lib/components/ui/AppFooter.svelte';

  interface Feedback {
    status: 'good' | 'bad';
    message: string;
  }

  const PERIOD_KEY = 'kirchhoff-trainer-period';

  /** The address wins; otherwise the period used last; otherwise the current one, periode 2. */
  function initialPeriod(): PeriodId {
    const fromHash = periodFromHash(location.hash);
    if (fromHash) return fromHash;
    try {
      const stored = localStorage.getItem(PERIOD_KEY);
      if (stored === 'net1' || stored === 'neta') return stored;
    } catch {
      // Storage unavailable — fall through to the default.
    }
    return 'neta';
  }

  const startPeriod = initialPeriod();
  /** Each period remembers its own tab while you look at the other one. */
  const lastCategory: Record<PeriodId, CategoryId> = { net1: CATEGORIES[0].id, neta: NETA_CATEGORIES[0].id };
  const startCategory = lastCategory[startPeriod];

  let period = $state<PeriodId>(startPeriod);
  let meta = $derived(PERIODS[period]);
  let currentCategoryId = $state<CategoryId>(startCategory);
  let currentProblem = $state<Problem>(generators[startCategory](statsStore.for(startCategory).streak));
  let solved = $state(false);
  let feedback = $state<Feedback | null>(null);
  let view = $state<View>('practice');
  let theoryOpen = $state(false);
  /** "C" from "Week C · …" or "§3.4–3.6" from "§3.4–3.6 · …", so the theory panel opens at the current exercise's section. */
  let theoryWeek = $derived(meta.categories.find((c) => c.id === currentCategoryId)?.group.split(' · ')[0].replace('Week ', ''));

  function show(problem: Problem) {
    currentProblem = problem;
    solved = false;
    feedback = null;
  }

  function newProblem() {
    show(generators[currentCategoryId](statsStore.for(currentCategoryId).streak));
  }

  /** Continues a multi-step exercise on the same circuit, or starts a fresh one. */
  function nextProblem() {
    if (currentProblem.next) show(currentProblem.next);
    else newProblem();
  }

  function selectCategory(id: CategoryId) {
    currentCategoryId = id;
    view = 'practice';
    newProblem();
  }

  function selectPeriod(next: PeriodId) {
    if (next === period) return;
    lastCategory[period] = currentCategoryId;
    period = next;
    currentCategoryId = lastCategory[next];
    if (!PERIODS[next].nav.some((n) => n.id === view)) view = 'practice';
    newProblem();
  }

  // The period lives in the address (#periode-1, #periode-2), so each has its own link and Back works.
  $effect(() => {
    const onHash = () => {
      const p = periodFromHash(location.hash);
      if (p) selectPeriod(p);
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  });

  $effect(() => {
    if (location.hash !== meta.hash) history.replaceState(null, '', meta.hash);
    document.title = `Kirchhoff Trainer · ${meta.name}`;
    try {
      localStorage.setItem(PERIOD_KEY, period);
    } catch {
      // Then the next visit just opens the default period.
    }
  });

  function checkAnswer(raw: string) {
    if (solved) return;

    const value = parseAnswer(raw);
    if (Number.isNaN(value)) {
      feedback = { status: 'bad', message: currentProblem.choices ? 'Kies eerst een antwoord.' : 'Vul eerst een getal in.' };
      return;
    }

    const correct = isWithinTolerance(value, currentProblem.answer, currentProblem.tolerance);
    statsStore.recordAttempt(currentCategoryId, correct);

    if (correct) {
      solved = true;
      feedback = {
        status: 'good',
        message: currentProblem.choices ? 'Goed, dat klopt!' : `Goed! ${fmt(currentProblem.answer)} ${currentProblem.unit} is correct.`,
      };
    } else {
      feedback = { status: 'bad', message: 'Nog niet juist. Probeer opnieuw, of bekijk de uitwerking.' };
    }
  }

  /** Only the period on screen: clearing periode 2 leaves the periode 1 scores alone, and the other way round. */
  function resetProgress() {
    statsStore.reset(meta.categories.map((c) => c.id));
    examStore.reset((period === 'net1' ? EXAMS : HOMEWORK_A).map((e) => e.id));
  }
</script>

<div class="app" class:with-theory={theoryOpen}>
  <PeriodSwitch {period} />

  <AppHeader
    period={meta}
    {view}
    {theoryOpen}
    onNavigate={(v) => (view = v)}
    onToggleTheory={() => (theoryOpen = !theoryOpen)}
    onResetStats={resetProgress}
  />

  {#if view === 'practice'}
    <CategoryTabs categories={meta.categories} activeId={currentCategoryId} onSelect={selectCategory} />
    <LawLegend {period} />
  {/if}

  {#if view === 'practice'}
    <main class="layout">
      <CircuitCard problem={currentProblem} />
      <QuestionCard problem={currentProblem} {solved} {feedback} onCheck={checkAnswer} onNext={nextProblem} />
    </main>
  {/if}

  <!-- Kept mounted so filled-in answers and tweaked values survive a quick look elsewhere. -->
  <div hidden={!(period === 'net1' && view === 'lab')}>
    <LabView />
  </div>

  <div hidden={!(period === 'neta' && view === 'lab')}>
    <BucketLab />
  </div>

  <div hidden={!(period === 'net1' && view === 'exam')}>
    <ExamView exams={EXAMS} heading="Tentamenhoek">
      {#snippet intro()}
        <p>
          Oefen zoals op het tentamen: werk alle opgaven uit (op papier of in het kladblok), vul je antwoorden in en laat de
          toets pas aan het eind nakijken. Daarna zie je per deelvraag het juiste antwoord en de uitwerking.
        </p>
        <p class="exam-topics">
          Tentamenstof (les 7): knooppuntspanning · stroomwet van Kirchhoff · superpositie · Thévenin &amp; Norton · maximum
          power transfer · vervangingsweerstand — plus vermogen en spanningsdeling uit de oefentoets.
        </p>
      {/snippet}
    </ExamView>
  </div>

  <div hidden={!(period === 'neta' && view === 'homework')}>
    <ExamView exams={HOMEWORK_A} heading="Huiswerk periode 2" allLabel="Alle huiswerk">
      {#snippet intro()}
        <p>
          De opgaven van het huiswerkblad, uit <i>Electrical Engineering: Principles &amp; Applications</i> (Hambley),
          hoofdstuk 3 en 5. Werk ze uit op papier, vul je antwoorden in en laat ze aan het eind nakijken. Daarna zie je
          per deelvraag de uitwerking, en bij de "schets op schaal"-opgaven de grafieken en fasordiagrammen.
        </p>
        <p class="exam-topics">
          Vetgedrukt op het blad (extra belangrijk): P3.45 · P3.62 · P5.3 · P5.5 · P5.8 · P5.21 · P5.26 · P5.33 ·
          P5.37 · P5.38 · P5.40 · P5.45 · P5.48 · P5.50 · P5.54 · P5.69 · P5.76 · P5.79 · P5.80 · P5.87 · P5.89 · P5.90 ·
          P5.92. "Schets"-vragen zijn omgezet in
          waarden die je uit je schets moet kunnen halen; uitlegvragen zijn meerkeuze.
        </p>
      {/snippet}
    </ExamView>
  </div>

  <Scratchpad circuit={view === 'practice' ? currentProblem.circuit : null} accent={currentProblem.accent} />

  {#if view === 'practice'}
    <AppFooter />
  {/if}
</div>

<TheoryDrawer open={theoryOpen} {period} week={view === 'practice' ? theoryWeek : undefined} onClose={() => (theoryOpen = false)} />
