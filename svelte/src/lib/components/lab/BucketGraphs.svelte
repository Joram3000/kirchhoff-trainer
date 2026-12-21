<script lang="ts">
  import { AC_LEVEL, VMAX, energy, sampleAt, type Focus, type Sample } from '../../lab/bucket';
  import { fmt } from '../../utils/format';

  interface Props {
    /** Which graph is given in advance (drawn dashed for the whole run) — or none when you pump yourself. */
    given: 'i' | 'v' | 'hand';
    /** The run: the whole program, or what has been recorded so far. */
    samples: Sample[];
    /** End of the time axis, in ms. */
    tEnd: number;
    /** How far the run has played, in ms: the traces are drawn up to here. */
    playT: number;
    /** The moment on show (cursor), ≤ playT. */
    shownT: number;
    /** µF, for q and w. */
    C: number;
    /** V at t = 0. */
    v0: number;
    /** Period in ms of an alternating voltage, else null; v then runs through both signs. */
    period?: number | null;
    focus: Focus | null;
    /** A moment picked on the graph, or null when the pointer leaves. */
    onScrub: (t: number | null) => void;
  }

  let { given, samples, tEnd, playT, shownT, C, v0, period = null, focus, onScrub }: Props = $props();

  const W = 666;
  const X0 = 56;
  const X1 = 586;
  const H = 88;
  /** Tops of the panels, in the order of the homework sketches: v, i, p, w. */
  const TOP = { v: 26, i: 156, p: 286, w: 416 };
  const BOTTOM = TOP.w + H;
  type Key = keyof typeof TOP;
  const KEYS: Key[] = ['v', 'i', 'p', 'w'];

  const x = (t: number) => X0 + (t / tEnd) * (X1 - X0);
  let tStep = $derived(tEnd <= 12 ? 1 : tEnd <= 24 ? 2 : tEnd <= 60 ? 5 : 10);
  let tTicks = $derived(Array.from({ length: Math.floor(tEnd / tStep) + 1 }, (_, k) => k * tStep));

  const value = (s: Sample, key: Key) => (key === 'p' ? s.v * s.i : key === 'w' ? energy(C, s.v) : s[key]);

  /** A round upper limit, so a scale only changes in clear steps. */
  function nice(peak: number): number {
    const unit = 10 ** Math.floor(Math.log10(Math.max(peak, 1)));
    return ([1, 2, 4, 5, 8, 10].find((n) => n * unit >= peak - 1e-6) ?? 10) * unit;
  }
  const peakOf = (key: Key) => samples.reduce((max, s) => Math.max(max, Math.abs(value(s, key))), 0);
  let max = $derived<Record<Key, number>>({
    v: period ? AC_LEVEL : VMAX,
    i: given === 'hand' ? 8 : nice(Math.max(4, peakOf('i'))),
    p: nice(Math.max(10, peakOf('p'))),
    w: nice(Math.max(10, peakOf('w'))),
  });
  /** i and p (and an alternating v) can be negative, so their zero line runs through the middle. */
  const signed = (key: Key) => key === 'i' || key === 'p' || (key === 'v' && period !== null);
  const y = (key: Key, val: number) =>
    signed(key) ? TOP[key] + H / 2 - (val / max[key]) * (H / 2) : TOP[key] + H - (val / max[key]) * H;
  const ticks = (key: Key) =>
    key === 'v' && !period ? [0, 5, 10, 15, 20] : (signed(key) ? [-1, -0.5, 0, 0.5, 1] : [0, 0.5, 1]).map((f) => f * max[key]);

  const TITLE: Record<Key, string> = {
    v: 'v(t) · waterhoogte (V)',
    i: 'i(t) · pompstroom (mA)',
    p: 'p(t) = v·i · vermogen (mW)',
    w: 'w(t) = ½Cv² · energie (µJ)',
  };

  const line = (pts: Sample[], key: Key) =>
    pts.map((s, k) => `${k ? 'L' : 'M'}${x(s.t).toFixed(1)} ${y(key, value(s, key)).toFixed(1)}`).join(' ');
  /** The area between a trace and its zero line, up to the cursor. */
  const area = (pts: Sample[], key: Key) => `M${x(0)} ${y(key, 0)} ${line(pts, key).replace('M', 'L')} L${x(shownT).toFixed(1)} ${y(key, 0)} Z`;

  /** The samples up to time t, ending exactly at t. */
  function upTo(t: number): Sample[] {
    const out = samples.filter((s) => s.t < t);
    out.push(sampleAt(samples, t));
    return out;
  }

  let shown = $derived(upTo(playT));
  let past = $derived(upTo(shownT));
  let cur = $derived(sampleAt(samples, shownT));
  let dq = $derived(C * (cur.v - v0));
  let rate = $derived(cur.i / C);

  /** The slope triangle at the cursor: one time step across (backwards near the end). */
  let tri = $derived.by(() => {
    // On a sine the tangent only fits near the point, so a short stretch of the period.
    const step = period ? period / 8 : tStep;
    const dt = shownT > tEnd - 1.2 * step ? -step : step;
    return { x0: x(shownT), y0: y('v', cur.v), x1: x(shownT + dt), y1: y('v', cur.v + rate * dt) };
  });

  let svg: SVGSVGElement;
  function pick(e: PointerEvent) {
    if (playT <= 0) return;
    const ctm = svg.getScreenCTM();
    if (!ctm) return;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm.inverse());
    const t = ((p.x - X0) / (X1 - X0)) * tEnd;
    onScrub(Math.max(0, Math.min(playT, Math.round(t * 20) / 20)));
  }
</script>

<svg
  bind:this={svg}
  class="bk-graphs"
  viewBox="0 0 {W} {BOTTOM + 40}"
  role="img"
  aria-label="Grafieken van de spanning v(t), de stroom i(t), het vermogen p(t) en de energie w(t)"
  onpointermove={pick}
  onpointerdown={pick}
  onpointerleave={(e) => {
    if (e.pointerType === 'mouse') onScrub(null);
  }}
>
  <defs>
    {#each KEYS as key (key)}
      <clipPath id="bk-clip-{key}"><rect x={X0} y={TOP[key] - 4} width={X1 - X0} height={H + 8} /></clipPath>
    {/each}
  </defs>

  {#each KEYS as key (key)}
    <text class="bk-graph-title bk-{key}" x={X0} y={TOP[key] - 10}>{TITLE[key]}{given === key ? ' — gegeven' : ''}</text>
    {#each ticks(key) as tick (tick)}
      <line class="bk-grid" x1={X0} y1={y(key, tick)} x2={X1} y2={y(key, tick)} />
      <text class="bk-tick-text" x={X0 - 6} y={y(key, tick) + 3.5} text-anchor="end">{fmt(tick)}</text>
      {#if key === 'v'}<text class="bk-tick-text bk-q" x={X1 + 6} y={y(key, tick) + 3.5}>{fmt(C * tick)}</text>{/if}
    {/each}
    {#each tTicks as t (t)}
      <line class="bk-grid" x1={x(t)} y1={TOP[key]} x2={x(t)} y2={TOP[key] + H} />
    {/each}
    <line class="bk-axis" x1={X0} y1={y(key, 0)} x2={X1} y2={y(key, 0)} />
    {#if key === 'v'}
      <!-- The charge on the right: the same curve, C times bigger. -->
      <text class="bk-graph-title bk-q" x={W - 4} y={TOP.v - 10} text-anchor="end">q = C·v (µC)</text>
      <line class="bk-start" x1={X0} y1={y('v', v0)} x2={X1} y2={y('v', v0)} />
      {#if v0 > 0}
        <text class="bk-start-text" x={X1 - 4} y={y('v', v0) - 4} text-anchor="end">v(0) = {fmt(v0)} V</text>
      {/if}
    {/if}
    <g clip-path="url(#bk-clip-{key})">
      {#if key === 'i' && shownT > 0}<path class="bk-area" class:hl={focus === 'int' || focus === 'q'} d={area(past, 'i')} />{/if}
      {#if key === 'p' && shownT > 0}<path class="bk-area bk-area-w" class:hl={focus === 'w' || focus === 'p'} d={area(past, 'p')} />{/if}
      {#if given === key}<path class="bk-trace bk-given bk-{key}" d={line(samples, key)} />{/if}
      <path class="bk-trace bk-{key}" class:hl={focus === key} d={line(shown, key)} />
      {#if key === 'v' && playT > 0}
        <g class="bk-slope" class:hl={focus === 'rate'}>
          <path class="bk-slope-legs" d="M{tri.x0} {tri.y0} H{tri.x1} V{tri.y1}" />
          <line x1={tri.x0} y1={tri.y0} x2={tri.x1} y2={tri.y1} />
        </g>
      {/if}
    </g>
  {/each}

  {#if playT > 0 && Math.abs(rate) > 0.005}
    <!-- Above the triangle, where the trace does not run (it follows the hypotenuse); a sine leaves no free spot, so below its panel. -->
    <text
      class="bk-slope-text"
      class:hl={focus === 'rate'}
      x={period ? X1 : Math.max(X0 + 84, Math.min(X1 - 84, (tri.x0 + tri.x1) / 2))}
      y={period ? TOP.v + H + 15 : Math.max(TOP.v + 12, Math.min(tri.y0, tri.y1) - 9)}
      text-anchor={period ? 'end' : 'middle'}>dv/dt = {fmt(rate)} V/ms</text
    >
  {/if}
  {#if playT > 0}
    <!-- Beside the title: the area can lie on both sides of the axis. -->
    <text class="bk-area-text" class:hl={focus === 'int' || focus === 'q'} x={W - 4} y={TOP.i - 10} text-anchor="end">Δq = {fmt(dq)} µC</text>
  {/if}

  {#if period && playT >= period / 4}
    <!-- The first top of i (t = 0) and of v (a quarter period later). -->
    {@const xq = x(period / 4)}
    <g class="bk-lead">
      <line x1={xq} y1={y('v', peakOf('v'))} x2={xq} y2={TOP.v + H + 15} />
      <line x1={xq} y1={TOP.i} x2={xq} y2={y('i', 0)} />
      <path d="M{X0} {TOP.v + H + 7} v8 M{X0} {TOP.v + H + 11} H{xq}" />
      <text x={xq + 6} y={TOP.v + H + 15}>¼ periode = 90°</text>
    </g>
  {/if}

  <!-- Shared time axis and cursor. -->
  {#each tTicks as t (t)}
    <text class="bk-tick-text" x={x(t)} y={BOTTOM + 16} text-anchor="middle">{t}</text>
  {/each}
  <text class="bk-tick-text" x={X1 + 14} y={BOTTOM + 16}>t (ms)</text>
  {#if playT > 0}
    <line class="bk-cursor" x1={x(shownT)} y1={TOP.v - 4} x2={x(shownT)} y2={BOTTOM + 4} />
    {#each KEYS as key (key)}
      <circle class="bk-{key}" cx={x(shownT)} cy={y(key, value(cur, key))} r="4" />
    {/each}
    <text class="bk-cursor-text" x={x(shownT)} y={BOTTOM + 33} text-anchor="middle">t = {fmt(shownT)} ms</text>
  {/if}
</svg>
