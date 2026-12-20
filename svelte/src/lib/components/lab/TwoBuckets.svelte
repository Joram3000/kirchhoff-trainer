<script lang="ts">
  import { VMAX, parallelC, seriesC } from '../../lab/bucket';
  import { c, u } from '../../lab/bucketTex';
  import { m, d, renderMath } from '../../utils/tex';
  import { fmt } from '../../utils/format';
  import BucketShape from './BucketShape.svelte';

  let kind = $state<'parallel' | 'serie'>('parallel');
  let C1 = $state(3);
  let C2 = $state(6);
  let q = $state(36);

  let Ceq = $derived(kind === 'parallel' ? parallelC(C1, C2) : seriesC(C1, C2));
  /** As much as fits: the equivalent bucket is the one that fills up first. */
  let qMax = $derived(Math.floor(Ceq * VMAX * 2) / 2);
  let qq = $derived(Math.min(q, qMax));
  let v = $derived(qq / Ceq);
  let v1 = $derived(kind === 'parallel' ? v : qq / C1);
  let v2 = $derived(kind === 'parallel' ? v : qq / C2);
  let q1 = $derived(kind === 'parallel' ? C1 * v : qq);
  let q2 = $derived(kind === 'parallel' ? C2 * v : qq);

  function setKind(k: 'parallel' | 'serie') {
    kind = k;
    q = k === 'parallel' ? 36 : 12;
  }

  const BOTTOM = 276;
  const KV = 10;
  const PER_UF = 11;
  const PIPE_Y = BOTTOM - 12;
  const y = (volt: number) => BOTTOM - volt * KV;
  const RIM = BOTTOM - VMAX * KV - 8;
  /** The scale on the far left, shared by all buckets. */
  const RULER = 100;

  let wA = $derived(PER_UF * C1);
  let wB = $derived(PER_UF * C2);
  let wE = $derived(PER_UF * Ceq);
  let xA = $derived(120);
  /** Room between the buckets: at least enough for the pump (series) and for the values under them. */
  let gap = $derived(Math.max(kind === 'parallel' ? 40 : 84, 84 - wA / 2 - wB / 2));
  let xB = $derived(xA + wA + gap);
  let xEq = $derived(xB + wB + Math.max(64, 84 - wB / 2 - wE / 2));

  let formulas = $derived(
    kind === 'parallel'
      ? [
          `Ze zijn onderaan verbonden (communicerende vaten), dus het water staat in beide <b>even hoog</b>: dezelfde spanning.${d`${c('v', 'v')} = \frac{${c('q', 'q')}}{${c('C', 'C_1')} + ${c('C', 'C_2')}} = \frac{${u('q', qq, 'µC')}}{${u('C', C1, 'µF')} + ${u('C', C2, 'µF')}} = ${u('v', v, 'V')}`}`,
          `De bredere emmer bevat meer water:${d`\begin{aligned} ${c('q', 'q_1')} &= ${c('C', 'C_1')}${c('v', 'v')} = ${u('q', q1, 'µC')} \\ ${c('q', 'q_2')} &= ${c('C', 'C_2')}${c('v', 'v')} = ${u('q', q2, 'µC')} \end{aligned}`}`,
          `Twee emmers naast elkaar werken als <b>één brede emmer</b>: de bodems tellen op.${d`${c('C', 'C')} = ${c('C', 'C_1')} + ${c('C', 'C_2')} = ${u('C', Ceq, 'µF')}`}`,
        ]
      : [
          `In serie loopt <b>dezelfde stroom</b> door beide condensatoren, dus ze krijgen <b>evenveel lading</b>. Daarom zijn de pompen hier gekoppeld.${d`${c('q', 'q_1')} = ${c('q', 'q_2')} = ${u('q', qq, 'µC')}`}`,
          `Evenveel water in een smallere emmer staat hoger: de <b>kleinste C krijgt de grootste spanning</b>.${d`\begin{aligned} ${c('v', 'v_1')} &= \frac{${c('q', 'q')}}{${c('C', 'C_1')}} = ${u('v', v1, 'V')} \\ ${c('v', 'v_2')} &= \frac{${c('q', 'q')}}{${c('C', 'C_2')}} = ${u('v', v2, 'V')} \end{aligned}`}`,
          `De spanningen tellen op (KVL), dus de vervangende emmer heeft hoogte v₁ + v₂ voor dezelfde q. Hij is <b>smaller dan elk van beide</b>:${d`\begin{aligned} ${c('v', 'v')} &= ${c('v', 'v_1')} + ${c('v', 'v_2')} = ${u('v', v, 'V')} \\ ${c('C', 'C')} &= \frac{${c('q', 'q')}}{${c('v', 'v')}} = \frac{${c('C', 'C_1')}${c('C', 'C_2')}}{${c('C', 'C_1')} + ${c('C', 'C_2')}} = ${u('C', Ceq, 'µF')} \end{aligned}`}`,
        ],
  );
</script>

<div class="card circuit-card">
    <div class="circuit-caption">{kind === 'parallel' ? 'Parallel: één brede emmer' : 'Serie: evenveel lading, hoogtes tellen op'}</div>
    <svg class="bk-scene" viewBox="40 34 660 330" role="img" aria-label="Twee emmers en de emmer die ze samen vervangt">
      {#snippet pump(px: number)}
        <circle class="bk-pump-body" cx={px} cy={PIPE_Y} r="13" />
        <path class="bk-pump-arrow" d="M {px - 7} {PIPE_Y} H {px + 4} M {px} {PIPE_Y - 4} L {px + 7} {PIPE_Y} L {px} {PIPE_Y + 4} Z" />
      {/snippet}

      {#if kind === 'parallel'}
        <line class="bk-pipe" x1="58" y1={PIPE_Y} x2={xB} y2={PIPE_Y} />
        <line class="bk-pipe-water" x1="58" y1={PIPE_Y} x2={xB} y2={PIPE_Y} />
        {@render pump(60)}
        <text class="bk-dim-text" x="60" y={PIPE_Y - 22} text-anchor="middle">pomp</text>
      {:else}
        <line class="bk-pipe" x1="58" y1={PIPE_Y} x2={xA} y2={PIPE_Y} />
        <line class="bk-pipe-water" x1="58" y1={PIPE_Y} x2={xA} y2={PIPE_Y} />
        <line class="bk-pipe" x1={xA + wA + 14} y1={PIPE_Y} x2={xB} y2={PIPE_Y} />
        <line class="bk-pipe-water" x1={xA + wA + 14} y1={PIPE_Y} x2={xB} y2={PIPE_Y} />
        {@render pump(60)}
        {@render pump(xA + wA + 30)}
        <text class="bk-label bk-i" x="60" y={PIPE_Y - 20} text-anchor="middle">i</text>
        <text class="bk-label bk-i" x={xA + wA + 30} y={PIPE_Y - 20} text-anchor="middle">i</text>
        <text class="bk-dim-text" x="46" y={BOTTOM + 70}>Beide pompen geven dezelfde stroom i.</text>
      {/if}

      <line class="bk-tick" x1={RULER} y1={y(0)} x2={RULER} y2={y(VMAX)} />
      {#each Array.from({ length: VMAX / 4 + 1 }, (_, k) => k * 4) as volt (volt)}
        <line class="bk-tick" x1={RULER - 4} y1={y(volt)} x2={RULER} y2={y(volt)} />
        <text class="bk-tick-text" x={RULER - 7} y={y(volt) + 3.5} text-anchor="end">{volt}{volt === VMAX ? ' V' : ''}</text>
      {/each}
      <BucketShape cx={xA + wA / 2} bottom={BOTTOM} width={wA} kv={KV} v={v1} />
      <BucketShape cx={xB + wB / 2} bottom={BOTTOM} width={wB} kv={KV} v={v2} />
      <text class="bk-label bk-C" x={xA + wA / 2} y={RIM - 12} text-anchor="middle">C₁ = {fmt(C1)} µF</text>
      <text class="bk-label bk-C" x={xB + wB / 2} y={RIM - 12} text-anchor="middle">C₂ = {fmt(C2)} µF</text>

      <text class="bk-equals" x={xEq - 32} y={y(VMAX / 2) + 8} text-anchor="middle">=</text>
      {#if kind === 'parallel'}
        <BucketShape cx={xEq + wE / 2} bottom={BOTTOM} width={wE} kv={KV} {v} />
      {:else}
        <BucketShape cx={xEq + wE / 2} bottom={BOTTOM} width={wE} kv={KV} {v} bands={[{ v: v1, cls: '' }, { v: v2, cls: 'bk-water-b' }]} />
        {#if v1 > 1.4}<text class="bk-dim-text" x={xEq + wE + 8} y={y(v1 / 2) + 4}>v₁</text>{/if}
        {#if v2 > 1.4}<text class="bk-dim-text" x={xEq + wE + 8} y={y(v1 + v2 / 2) + 4}>v₂</text>{/if}
      {/if}
      <text class="bk-label bk-C" x={xEq + wE / 2} y={RIM - 12} text-anchor="middle">C = {fmt(Ceq)} µF</text>

      <!-- Parallel: one level line through all three buckets. -->
      {#if kind === 'parallel'}
        <line class="bk-level" x1={RULER} y1={y(v)} x2={xEq + wE + 8} y2={y(v)} />
      {/if}

      <!-- Level and charge under each bucket. -->
      <text class="bk-label bk-v" x={xA + wA / 2} y={BOTTOM + 26} text-anchor="middle">v₁ = {fmt(v1)} V</text>
      <text class="bk-label bk-v" x={xB + wB / 2} y={BOTTOM + 26} text-anchor="middle">v₂ = {fmt(v2)} V</text>
      <text class="bk-label bk-v" x={xEq + wE / 2} y={BOTTOM + 26} text-anchor="middle">v = {fmt(v)} V</text>
      <text class="bk-label bk-q" x={xA + wA / 2} y={BOTTOM + 44} text-anchor="middle">q₁ = {fmt(q1)} µC</text>
      <text class="bk-label bk-q" x={xB + wB / 2} y={BOTTOM + 44} text-anchor="middle">q₂ = {fmt(q2)} µC</text>
      <text class="bk-label bk-q" x={xEq + wE / 2} y={BOTTOM + 44} text-anchor="middle">q = {fmt(qq)} µC</text>
    </svg>
  </div>

<div class="layout">

  <div class="card lab-controls">
    <div class="lab-presets" role="group" aria-label="Schakeling">
      <button class="tab-btn" class:active={kind === 'parallel'} type="button" onclick={() => setKind('parallel')}>Parallel</button>
      <button class="tab-btn" class:active={kind === 'serie'} type="button" onclick={() => setKind('serie')}>Serie</button>
    </div>
    <label class="bk-control bk-C">
      <span>{@html renderMath(m`C_1`)}</span>
      <input type="range" min="1" max="10" step="0.5" bind:value={C1} />
      <output>{fmt(C1)} µF</output>
    </label>
    <label class="bk-control bk-C">
      <span>{@html renderMath(m`C_2`)}</span>
      <input type="range" min="1" max="10" step="0.5" bind:value={C2} />
      <output>{fmt(C2)} µF</output>
    </label>
    <label class="bk-control bk-q">
      <span>{@html renderMath(m`q`)}</span>
      <input type="range" min="0" max={qMax} step="0.5" value={qq} oninput={(e) => (q = Number(e.currentTarget.value))} />
      <output>{fmt(qq)} µC</output>
    </label>
    <p class="lab-sub">q is de lading die de pomp erin heeft gepompt{kind === 'serie' ? ' (in elke emmer)' : ' (samen)'}.</p>
  </div>
  <div class="card lab-controls">
    {#each formulas as f, k (k)}
      <div class="bk-two-step">{@html renderMath(f)}</div>
    {/each}
  </div>
</div>
