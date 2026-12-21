<script lang="ts">
  import { AC_END, AC_LEVEL, AC_MAX, BUCKET_PROGRAMS, T_END, VMAX, at, drainCurrent, drainFrom, energy, omega, sampleAt, simulate, simulateAC, step, type Focus, type Sample } from '../../lab/bucket';
  import { c, u } from '../../lab/bucketTex';
  import { m, num, renderMath } from '../../utils/tex';
  import { fmt } from '../../utils/format';
  import type { CircuitSpec } from '../../types';
  import CircuitDiagram from '../circuits/CircuitDiagram.svelte';
  import BucketScene from './BucketScene.svelte';
  import BucketGraphs from './BucketGraphs.svelte';
  import TwoBuckets from './TwoBuckets.svelte';

  let mode = $state<'one' | 'two'>('one');

  // ── One bucket ──────────────────────────────────────────
  let programId = $state(BUCKET_PROGRAMS[0].id);
  let program = $derived(BUCKET_PROGRAMS.find((p) => p.id === programId)!);
  let C = $state(BUCKET_PROGRAMS[0].C);
  let v0 = $state(BUCKET_PROGRAMS[0].v0);
  /** Amplitude (V) and frequency (Hz) of the alternating voltage. */
  let Vm = $state(8);
  let f = $state(100);
  let ac = $derived(program.wave !== undefined);
  /** The pump setting when you pump yourself, in mA. */
  let handI = $state(2);
  let playing = $state(false);
  /** How far the run has played, in ms. */
  let playT = $state(0);
  let speed = $state(1);
  /** A moment picked on the graphs; null follows the run. */
  let scrubT = $state<number | null>(null);
  /** What you pumped yourself so far. */
  let recorded = $state.raw<Sample[]>([{ t: 0, i: 0, v: 0 }]);
  let hover = $state<Focus | null>(null);
  let pinned = $state<Focus | null>(null);
  let focus = $derived(hover ?? pinned);
  let top: HTMLElement;

  /** Simulated ms per real second at 1×: one run of 10 ms takes 5 s. */
  const MS_PER_SECOND = 2;

  let v0Run = $derived(program.points && program.given === 'v' ? program.points[0][1] : v0);
  /** From this moment on an example is emptied instead of following its own graph. */
  let drainT0 = $state<number | null>(null);
  /** End of the time axis when you pump yourself or with alternating current; it grows when you go on. */
  let axisEnd = $state(T_END);
  let base = $derived(program.given === 'hand' ? recorded : ac ? simulateAC(C, Vm, f, axisEnd) : simulate(program, C, v0Run));
  let drained = $derived(drainT0 === null ? null : drainFrom(base, drainT0, C));
  let run = $derived(drained?.samples ?? base);
  let tEnd = $derived(program.given === 'hand' || ac ? axisEnd : (drained?.tEnd ?? T_END));
  /** The level where the run is now, whatever moment is picked in the graph. */
  /** The next press of the button goes on in the same graph instead of starting over. */
  let canExtend = $derived(program.given === 'hand' || (ac && axisEnd < AC_MAX));
  let level = $derived(sampleAt(run, playT).v);
  let shownT = $derived(scrubT ?? playT);
  let cur = $derived(sampleAt(run, shownT));
  let v = $derived(cur.v);
  /** The pump wants to go on, but the bucket is full or empty. */
  let status = $derived.by<'vol' | 'leeg' | null>(() => {
    const want = drained && shownT >= drainT0! ? -drained.I : program.given === 'i' ? at(program.points!, shownT) : program.given === 'hand' ? handI : 0;
    if (v >= VMAX - 1e-6 && want > 0) return 'vol';
    if (v <= 1e-6 && want < 0) return 'leeg';
    return null;
  });
  /** Pumping yourself, "now" is the slider setting (also while paused); a moment picked in the graph shows what was recorded. */
  let i = $derived(program.given === 'hand' && scrubT === null ? (status ? 0 : handI) : cur.i);
  let rate = $derived(i / C);
  let dq = $derived(C * (v - v0Run));
  let w = $derived(energy(C, v));
  let p = $derived(v * i);
  /** Amplitude of the alternating current, in mA. */
  let Im = $derived(omega(f) * C * Vm);

  function reset() {
    playing = false;
    playT = 0;
    scrubT = null;
    drainT0 = null;
    axisEnd = ac ? AC_END : T_END;
    recorded = [{ t: 0, i: handI, v: v0 }];
  }

  function choose(id: string) {
    const p = BUCKET_PROGRAMS.find((x) => x.id === id)!;
    programId = id;
    C = p.C;
    v0 = p.points && p.given === 'v' ? p.points[0][1] : p.v0;
    if (p.wave) ({ Vm, f } = p.wave);
    reset();
  }

  function setC(x: number) {
    C = x;
    // What you pumped was recorded with the old bucket; start over so q = C·v holds for the whole run.
    if (program.given === 'hand') reset();
  }

  function setV0(x: number) {
    v0 = x;
    if (program.given === 'hand') reset();
  }

  function playPause() {
    if (playing) {
      playing = false;
      return;
    }
    if (playT >= tEnd) {
      if (canExtend) axisEnd += ac ? AC_END : T_END;
      else reset();
    }
    scrubT = null;
    playing = true;
  }

  /** Empties the bucket from where the run is now; the graphs simply go on. */
  function drain() {
    scrubT = null;
    if (program.given === 'hand') {
      // The slider goes along, so you can take over at any moment.
      handI = -Math.min(8, drainCurrent(C, level));
      axisEnd = Math.max(axisEnd, Math.ceil(playT + (C * level) / -handI + 0.5));
    } else {
      drainT0 = playT;
    }
    playing = true;
  }

  function advance(dt: number) {
    const t = Math.min(tEnd, playT + dt);
    const h = t - playT;
    if (program.given === 'hand' && h > 0) {
      const last = recorded[recorded.length - 1];
      const r = step(last.v, handI, C, h);
      recorded = [...recorded, { t, i: r.i, v: r.v }];
    }
    playT = t;
    if (t >= tEnd) playing = false;
  }

  $effect(() => {
    if (!playing) return;
    let last = performance.now();
    let frame = requestAnimationFrame(function tick(now) {
      // A long pause (another tab) counts as one short step, so the run does not jump ahead.
      advance(Math.min(0.1, (now - last) / 1000) * MS_PER_SECOND * speed);
      last = now;
      frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  });

  function show(id: string | null, f: Focus) {
    if (id && id !== programId) choose(id);
    pinned = f;
    top?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  const circuit: CircuitSpec = {
    kind: 'grid',
    wires: [
      [[0, 0], [1.7, 0]],
      [[0, 1.7], [1.7, 1.7]],
    ],
    elements: [
      { kind: 'I', from: [0, 1.7], to: [0, 0], toward: 'to', label: 'pomp', side: 'left' },
      { kind: 'C', from: [1.7, 0], to: [1.7, 1.7], label: 'emmer', side: 'right', polarity: { plus: 'from', label: 'v', side: 'left' } },
    ],
    arrows: [{ at: [0.85, 0], dir: 'right', label: 'i', side: 'above' }],
  };

  // ── Formulas with the numbers of the moment on show ─────
  interface Tile {
    key: Focus;
    title: string;
    formula: string;
    bucket: string;
    live: string;
    use: string;
  }

  let tiles = $derived<Tile[]>([
    {
      key: 'q',
      title: 'Lading en spanning',
      formula: m`${c('q', 'q')} = ${c('C', 'C')} \cdot ${c('v', 'v')}`,
      bucket: 'Hoeveelheid water = bodem × hoogte.',
      live: m`${c('q', 'q')} = ${u('C', C, 'µF')} \cdot ${u('v', v, 'V')} = ${u('q', C * v, 'µC')}`,
      use: 'Je kent twee van de drie: q, C en v.',
    },
    {
      key: 'rate',
      title: 'Stroom en stijgsnelheid',
      formula: m`${c('i', 'i')} = ${c('C', 'C')} \cdot \frac{d${c('v', 'v')}}{dt}`,
      bucket: 'Pompstroom = bodem × hoe snel het water stijgt. Een brede emmer stijgt langzaam.',
      live:
        program.given === 'v'
          ? m`${c('i', 'i')} = ${u('C', C, 'µF')} \cdot ${u('v', rate, 'V/ms', true)} = ${u('i', i, 'mA')}`
          : m`\frac{d${c('v', 'v')}}{dt} = \frac{${c('i', 'i')}}{${c('C', 'C')}} = \frac{${u('i', i, 'mA')}}{${u('C', C, 'µF')}} = ${u('v', rate, 'V/ms')}`,
      use: 'Je kent v(t) en zoekt i: neem de helling van v, keer C.',
    },
    {
      key: 'int',
      title: 'Spanning uit de stroom',
      formula: m`${c('v', 'v(t)')} = ${c('v', 'v(0)')} + \frac{1}{${c('C', 'C')}}\int_0^t ${c('i', 'i')}\,dt`,
      bucket: 'Hoogte nu = wat er al in zat + bijgepompt water ÷ bodem.',
      live: m`${c('v', 'v')} = ${u('v', v0Run, 'V')} + \frac{${u('q', dq, 'µC')}}{${u('C', C, 'µF')}} = ${u('v', v, 'V')}`,
      use: 'Je kent i(t) en zoekt v: het oppervlak onder i is Δq; deel door C en tel v(0) erbij.',
    },
    {
      key: 'w',
      title: 'Energie',
      formula: m`${c('w', 'w')} = \tfrac12 ${c('C', 'C')}${c('v', 'v')}^2 = \tfrac12 ${c('q', 'q')}${c('v', 'v')}`,
      bucket: 'Het water zit gemiddeld op halve hoogte (het zwaartepunt ligt op v/2): daarom de ½.',
      live: m`${c('w', 'w')} = \tfrac12 \cdot ${u('C', C, 'µF')} \cdot (${u('v', v, 'V')})^2 = ${u('w', w, 'µJ')}`,
      use: 'Alleen de spanning van nu telt, niet hoe je er gekomen bent.',
    },
    {
      key: 'p',
      title: 'Vermogen',
      formula: m`${c('p', 'p')} = ${c('v', 'v')} \cdot ${c('i', 'i')}`,
      bucket: 'Pompen tegen de waterdruk in: hoe hoger het water staat, hoe zwaarder het pompen.',
      live: m`${c('p', 'p')} = ${u('v', v, 'V')} \cdot ${u('i', i, 'mA', true)} = ${u('p', p, 'mW')}`,
      use:
        Math.abs(p) < 0.005
          ? 'Nu 0: er gaat geen energie in of uit.'
          : p > 0
            ? 'Nu positief: er gaat energie de emmer in.'
            : 'Nu negatief: de emmer geeft energie terug.',
    },
  ]);

  /** "I know … and I'm looking for …": which formula, with a button that shows it in the bucket. */
  const GUIDE: { know: string; want: string; formula: string; why: string; program: string | null; focus: Focus }[] = [
    {
      know: 'v(t), als grafiek of formule',
      want: 'de stroom i',
      formula: m`${c('i', 'i')} = ${c('C', 'C')}\,\frac{d${c('v', 'v')}}{dt}`,
      why: 'Kijk naar de <b>helling</b> van v. Vlak stuk → i = 0; recht stuk → i constant.',
      program: 'vgiven',
      focus: 'rate',
    },
    {
      know: 'i(t), als grafiek of formule',
      want: 'de spanning v',
      formula: m`${c('v', 'v(t)')} = ${c('v', 'v(t_0)')} + \frac{1}{${c('C', 'C')}}\int_{t_0}^{t} ${c('i', 'i')}\,dt`,
      why: 'Neem het <b>oppervlak</b> onder i (onder de as telt negatief), deel door C en vergeet v(t₀) niet.',
      program: 'block',
      focus: 'int',
    },
    {
      know: 'v(t) is een sinus met Vₘ en ω',
      want: 'de stroom i',
      formula: m`${c('i', 'I_m')} = \omega\,${c('C', 'C')}\,${c('v', 'V_m')}`,
      why: 'De helling van een sinus is een cosinus: i <b>loopt 90° voor</b> op v. Hogere frequentie → meer stroom.',
      program: 'ac',
      focus: 'rate',
    },
    {
      know: 'een constante stroom I',
      want: 'hoe lang het duurt',
      formula: m`\Delta t = \frac{${c('C', 'C')}\,\Delta ${c('v', 'v')}}{${c('i', 'I')}}`,
      why: 'Het water stijgt dan steeds even snel: v loopt in een rechte lijn.',
      program: 'const',
      focus: 'rate',
    },
    {
      know: 'C en v (of q)',
      want: 'de lading q (of v)',
      formula: m`${c('q', 'q')} = ${c('C', 'C')}\,${c('v', 'v')}`,
      why: 'De grafiek van q is die van v, alleen C keer zo groot.',
      program: null,
      focus: 'q',
    },
    {
      know: 'C en v',
      want: 'de opgeslagen energie',
      formula: m`${c('w', 'w')} = \tfrac12 ${c('C', 'C')}${c('v', 'v')}^2 = \frac{${c('q', 'q')}^2}{2${c('C', 'C')}}`,
      why: 'Alleen de spanning van dat moment telt. Is v weer gelijk, dan is w ook weer gelijk.',
      program: null,
      focus: 'w',
    },
    {
      know: 'v en i op één moment',
      want: 'het vermogen',
      formula: m`${c('p', 'p')} = ${c('v', 'v')}\,${c('i', 'i')}`,
      why: 'Positief: de condensator neemt energie op. Negatief: hij geeft die terug.',
      program: null,
      focus: 'p',
    },
  ];
</script>

<section class="lab bk-lab" bind:this={top}>
  <div class="card lab-intro">
    <h2>Condensator-speeltuin: de emmer</h2>
    <p>
      Een condensator werkt als een emmer met rechte wanden en een pomp onderin. De pomp is de stroom, de waterhoogte is
      de spanning en de breedte van de bodem is de capaciteit. Alle formules van de condensator zeggen hetzelfde als
      "hoeveelheid water = bodem × hoogte". Speel ermee en kijk welke formule bij welk deel van de emmer hoort.
    </p>
    <div class="lab-presets" role="group" aria-label="Onderdeel">
      <button class="tab-btn" class:active={mode === 'one'} type="button" onclick={() => (mode = 'one')}>Eén emmer: opladen en ontladen</button>
      <button class="tab-btn" class:active={mode === 'two'} type="button" onclick={() => (mode = 'two')}>Twee emmers: serie en parallel</button>
    </div>
    <div class="bk-dictionary" aria-label="Vertaling van emmer naar condensator">
      <span class="bk-dict-head">In de emmer</span><span class="bk-dict-head">Bij de condensator</span><span class="bk-dict-head">Eenheid</span>
      <span>hoeveelheid water</span><span class="bk-q">lading q</span><span>µC</span>
      <span>waterhoogte</span><span class="bk-v">spanning v</span><span>V</span>
      <span>bodem (breedte)</span><span class="bk-C">capaciteit C</span><span>µF</span>
      <span>pompstroom</span><span class="bk-i">stroom i</span><span>mA</span>
      <span>stijgsnelheid</span><span class="bk-v">dv/dt</span><span>V/ms</span>
      <span>werk om het water op te pompen</span><span class="bk-w">energie w</span><span>µJ</span>
    </div>
    <p class="lab-sub">
      Een bredere emmer krijg je bij een echte condensator met grotere platen of met de platen dichter bij elkaar: C = εA/d.
      De eenheden passen precies: µF · V = µC, µC / µF = V, µF · V/ms = mA en mA · ms = µC.
    </p>
  </div>

  {#if mode === 'one'}
    <div class="layout">
      <div class="card circuit-card">
        <div class="circuit-caption">{program.title}</div>
        <BucketScene {C} {v} v0={v0Run} vMin={ac ? -AC_LEVEL : 0} {i} {focus} {status} />
        {#if status === 'vol'}
          <p class="bk-warning">De emmer is vol: de pomp stopt. Een echte condensator heeft ook een maximale spanning; daarboven slaat hij door.</p>
        {:else if status === 'leeg'}
          <p class="bk-warning">
            De emmer is leeg: de pomp stopt. Een echte condensator kan wel negatief worden (dan wisselen de platen van lading),
            maar deze emmer niet. Bij "Wisselstroom" ligt 0 V halverwege, en dan kan het wel.
          </p>
        {/if}
        <div class="bk-circuit-row">
          <div class="bk-mini-circuit"><CircuitDiagram {circuit} /></div>
          <p class="lab-sub">
            Hetzelfde als schema: de pomp is een <b>stroombron</b>, de emmer is de <b>condensator</b>. De pijl van de pomp
            is de referentierichting; bij een negatieve stroom loopt het water terug.
          </p>
        </div>
      </div>

      <div class="card lab-controls">
        <div class="lab-presets" role="group" aria-label="Voorbeeld">
          {#each BUCKET_PROGRAMS as pr (pr.id)}
            <button class="tab-btn" class:active={pr.id === programId} type="button" onclick={() => choose(pr.id)}>{pr.title}</button>
          {/each}
        </div>
        <p class="lab-desc">{@html program.look}</p>

        <label class="bk-control bk-C">
          <span>{@html renderMath(m`C`)}</span>
          <input type="range" min="1" max="10" step="0.5" value={C} oninput={(e) => setC(Number(e.currentTarget.value))} />
          <output>{fmt(C)} µF</output>
        </label>
        {#if ac}
          <label class="bk-control bk-v">
            <span>{@html renderMath(m`V_m`)}</span>
            <input type="range" min="1" max={AC_LEVEL} step="0.5" bind:value={Vm} />
            <output>{fmt(Vm)} V</output>
          </label>
          <label class="bk-control">
            <span>{@html renderMath(m`f`)}</span>
            <input type="range" min="50" max="200" step="25" bind:value={f} />
            <output>{fmt(f)} Hz</output>
          </label>
        {:else}
          <label class="bk-control bk-v" class:is-off={program.given === 'v'}>
            <span>{@html renderMath(m`v(0)`)}</span>
            <input
              type="range"
              min="0"
              max={VMAX}
              step="0.5"
              value={v0Run}
              disabled={program.given === 'v'}
              oninput={(e) => setV0(Number(e.currentTarget.value))}
            />
            <output>{fmt(v0Run)} V</output>
          </label>
        {/if}
        {#if program.given === 'hand'}
          <label class="bk-control bk-i">
            <span>{@html renderMath(m`i`)}</span>
            <input type="range" min="-8" max="8" step="0.5" bind:value={handI} />
            <output>{fmt(handI)} mA</output>
          </label>
        {/if}
        <p class="lab-sub">
          {ac
            ? 'Vₘ is hoe ver het water boven en onder het nulpeil komt, f hoe vaak het per seconde op en neer gaat.'
            : program.given === 'v'
            ? 'Hier ligt v(t) vast, dus ook v(0). Verander C en kijk wat de stroom moet doen.'
            : 'C is de breedte van de emmer, v(0) het water dat er al in zit.'}
        </p>

        <div class="bk-play">
          <button class="primary-btn" type="button" onclick={playPause}>
            {playing ? '❚❚ Pauze' : playT >= tEnd && !canExtend ? '↺ Nog een keer' : playT > 0 ? '▶ Verder' : '▶ Start'}
          </button>
          <button class="ghost-btn subtle" type="button" onclick={reset} disabled={playT === 0}>Terug naar t = 0</button>
          {#if !ac}
            <button class="ghost-btn subtle" type="button" onclick={drain} disabled={level < 0.05 || drained !== null || program.id === 'drain'}>Laat leeglopen</button>
          {/if}
          <label class="bk-speed">
            Tempo
            <select bind:value={speed}>
              <option value={0.5}>langzaam</option>
              <option value={1}>normaal</option>
              <option value={2}>snel</option>
            </select>
          </label>
        </div>
        {#if drained}
          <p class="lab-sub">
            Vanaf t = {fmt(drainT0!)} ms loopt de emmer leeg met i = −{fmt(drained.I)} mA. Dat duurt Δt = C·v/I =
            {fmt(drained.tEmpty - drainT0!)} ms.
          </p>
        {/if}
        <p class="bk-time">
          t = {fmt(shownT)} ms {scrubT !== null ? '(aangewezen in de grafiek)' : ''}
        </p>
      </div>
    </div>

    <div class="card">
      <h3>De vier grafieken: v, i, p en w</h3>
      <p class="lab-sub">
        Wijs (of tik) een moment aan in de grafiek om de emmer op dat moment te zien. Het gekleurde <span class="bk-q">oppervlak onder i</span>
        is het bijgepompte water Δq. Het driehoekje bij v is de <span class="bk-v">helling dv/dt</span>: die is altijd i/C. Rechts staat
        dezelfde v-grafiek als lading: q = C·v. Onderaan het <span class="bk-p">vermogen p = v·i</span> en de
        <span class="bk-w">energie w = ½Cv²</span>: het oppervlak onder p is hoeveel w verandert. Is p negatief, dan daalt w.
      </p>
      <BucketGraphs given={program.given} samples={run} {tEnd} {playT} {shownT} {C} v0={v0Run} period={ac ? 1000 / f : null} {focus} onScrub={(t) => (scrubT = t)} />
    </div>

    {#if ac}
      <div class="card">
        <h3>Wisselstroom: dezelfde formule, nu met een sinus</h3>
        <ol class="bk-ac-steps">
          <li>
            De spanning is een sinus. {@html renderMath(m`${c('v', 'v(t)')} = ${c('v', 'V_m')}\sin(\omega t)`)} met
            {@html renderMath(m`\omega = 2\pi f = ${num(Math.round(omega(f) * 1000))}\,\mathrm{rad/s}`)}.
          </li>
          <li>
            De stroom is weer C keer de helling, en de helling van een sinus is een cosinus.
            {@html renderMath(m`${c('i', 'i(t)')} = ${c('C', 'C')}\,\frac{d${c('v', 'v')}}{dt} = \omega ${c('C', 'C')}${c('v', 'V_m')}\cos(\omega t)`)}
          </li>
          <li>
            De top van de stroom is dus
            {@html renderMath(m`${c('i', 'I_m')} = \omega ${c('C', 'C')}${c('v', 'V_m')} = ${u('i', Im, 'mA')}`)}. Een bredere
            emmer of sneller heen en weer: meer water per ms, dus meer stroom.
          </li>
          <li>
            De verhouding tussen de toppen is de grootte van de impedantie.
            {@html renderMath(m`|Z_C| = \frac{${c('v', 'V_m')}}{${c('i', 'I_m')}} = \frac{1}{\omega ${c('C', 'C')}} = ${num(Math.round((Vm / Im) * 1000))}\,\Omega`)}
          </li>
        </ol>
        <p class="lab-sub">
          In fasoren is dat kwart periode voorlopen de factor j: {@html renderMath(m`\mathbf{I} = j\omega C\,\mathbf{V}`)}. Kijk
          ook naar p: die is even vaak positief als negatief. De condensator leent energie en geeft die weer terug, dus
          gemiddeld is het vermogen 0.
        </p>
      </div>
    {/if}

    <div class="card">
      <h3>De formules, met de getallen van nu</h3>
      <p class="lab-sub">Wijs een formule aan (of tik erop) en zie welk deel van de emmer en de grafiek erbij hoort.</p>
      <div class="bk-tiles">
        {#each tiles as tile (tile.key)}
          <button
            type="button"
            class="bk-tile"
            class:active={focus === tile.key}
            aria-pressed={pinned === tile.key}
            onmouseenter={() => (hover = tile.key)}
            onmouseleave={() => (hover = null)}
            onfocus={() => (hover = tile.key)}
            onblur={() => (hover = null)}
            onclick={() => (pinned = pinned === tile.key ? null : tile.key)}
          >
            <span class="bk-tile-title">{tile.title}</span>
            <span class="bk-tile-formula">{@html renderMath(tile.formula)}</span>
            <span class="bk-tile-bucket">{tile.bucket}</span>
            <span class="bk-tile-live">{@html renderMath(tile.live)}</span>
            <span class="bk-tile-use">{tile.use}</span>
          </button>
        {/each}
      </div>
    </div>
  {:else}
    <TwoBuckets />
  {/if}

  <div class="card">
    <h3>Welke formule heb ik nodig?</h3>
    <p class="lab-sub">Kijk eerst wat je weet en wat je zoekt. Bijna elke condensatorvraag valt in één van deze rijen.</p>
    <div class="bk-guide">
      {#each GUIDE as g, k (k)}
        <div class="bk-guide-row">
          <div class="bk-guide-q"><span>Je weet</span> {g.know}<br /><span>Je zoekt</span> {g.want}</div>
          <div class="bk-guide-f">{@html renderMath(g.formula)}</div>
          <div class="bk-guide-why">{@html g.why}</div>
          {#if mode === 'one'}
            <button class="ghost-btn subtle" type="button" onclick={() => show(g.program, g.focus)}>Laat zien</button>
          {/if}
        </div>
      {/each}
    </div>
    <h3 class="bk-pitfalls-title">Valkuilen</h3>
    <ul class="bk-pitfalls">
      <li><b>Vergeet v(t₀) niet.</b> Er kan al water in de emmer zitten voordat je begint te pompen.</li>
      <li><b>Oppervlak onder de as telt negatief.</b> Dan pompt de stroom water weg en daalt v.</li>
      <li><b>De spanning kan niet springen.</b> De waterstand kan niet in één keer omhoog; daarvoor is een oneindig grote pompstroom nodig.</li>
      <li><b>Constante spanning betekent i = 0.</b> Een emmer waar niet in gepompt wordt, blijft gewoon staan. Daarom is een condensator bij gelijkstroom een open verbinding.</li>
      <li><b>Het hoogste punt van v</b> ligt waar i van teken wisselt, niet waar i het grootst is.</li>
    </ul>
  </div>
</section>
