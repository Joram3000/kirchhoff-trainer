<script lang="ts">
  import { T_END, VMAX, sampleAt, type Focus, type Sample } from '../../lab/bucket';
  import { fmt } from '../../utils/format';

  interface Props {
    /** Which graph is given in advance (drawn dashed for the whole run) — or none when you pump yourself. */
    given: 'i' | 'v' | 'hand';
    /** The run: the whole program, or what has been recorded so far. */
    samples: Sample[];
    /** How far the run has played, in ms: the traces are drawn up to here. */
    playT: number;
    /** The moment on show (cursor), ≤ playT. */
    shownT: number;
    /** µF, for the q scale. */
    C: number;
    /** V at t = 0. */
    v0: number;
    focus: Focus | null;
    /** A moment picked on the graph, or null when the pointer leaves. */
    onScrub: (t: number | null) => void;
  }

  let { given, samples, playT, shownT, C, v0, focus, onScrub }: Props = $props();

  const W = 666;
  const X0 = 56;
  const X1 = 586;
  const I_TOP = 26;
  const V_TOP = 176;
  const H = 104;
  const x = (t: number) => X0 + (t / T_END) * (X1 - X0);

  /** A round upper limit for the current axis, so the scale only changes in clear steps. */
  let iMax = $derived.by(() => {
    const peak = given === 'hand' ? 8 : Math.max(...samples.map((s) => Math.abs(s.i)));
    return [4, 5, 8, 10, 15, 20, 25, 30, 40, 50, 60].find((n) => n >= peak - 1e-9) ?? Math.ceil(peak / 10) * 10;
  });
  const yi = (i: number) => I_TOP + H / 2 - (i / iMax) * (H / 2);
  const yv = (v: number) => V_TOP + H - (v / VMAX) * H;

  function path(pts: Sample[], key: 'i' | 'v'): string {
    const f = key === 'i' ? yi : yv;
    return pts.map((s, k) => `${k ? 'L' : 'M'}${x(s.t).toFixed(1)} ${f(s[key]).toFixed(1)}`).join(' ');
  }

  /** The samples up to time t, ending exactly at t. */
  function upTo(t: number): Sample[] {
    const out = samples.filter((s) => s.t < t);
    out.push(sampleAt(samples, t));
    return out;
  }

  let shown = $derived(upTo(playT));
  let cur = $derived(sampleAt(samples, shownT));
  let area = $derived.by(() => {
    if (shownT <= 0) return '';
    const pts = upTo(shownT);
    return `M${x(0)} ${yi(0)} ${pts.map((s) => `L${x(s.t).toFixed(1)} ${yi(s.i).toFixed(1)}`).join(' ')} L${x(shownT).toFixed(1)} ${yi(0)} Z`;
  });
  let dq = $derived(C * (cur.v - v0));
  let rate = $derived(cur.i / C);

  /** The slope triangle at the cursor: 1 ms across, dv/dt up (backwards near the end). */
  let tri = $derived.by(() => {
    const back = shownT > T_END - 1.2;
    const t1 = back ? shownT - 1 : shownT + 1;
    const v1 = back ? cur.v - rate : cur.v + rate;
    return { x0: x(shownT), y0: yv(cur.v), x1: x(t1), y1: yv(v1), back };
  });

  let svg: SVGSVGElement;
  function pick(e: PointerEvent) {
    if (playT <= 0) return;
    const ctm = svg.getScreenCTM();
    if (!ctm) return;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm.inverse());
    const t = ((p.x - X0) / (X1 - X0)) * T_END;
    onScrub(Math.max(0, Math.min(playT, Math.round(t * 20) / 20)));
  }
</script>

<svg
  bind:this={svg}
  class="bk-graphs"
  viewBox="0 0 {W} 318"
  role="img"
  aria-label="Grafieken van de stroom i(t) en de spanning v(t)"
  onpointermove={pick}
  onpointerdown={pick}
  onpointerleave={(e) => {
    if (e.pointerType === 'mouse') onScrub(null);
  }}
>
  <defs>
    <clipPath id="bk-clip-i"><rect x={X0} y={I_TOP - 4} width={X1 - X0} height={H + 8} /></clipPath>
    <clipPath id="bk-clip-v"><rect x={X0} y={V_TOP - 4} width={X1 - X0} height={H + 8} /></clipPath>
  </defs>

  <!-- Current -->
  <text class="bk-graph-title bk-i" x={X0} y={I_TOP - 10}>i(t) · pompstroom (mA){given === 'i' ? ' — gegeven' : ''}</text>
  {#each [-iMax, -iMax / 2, 0, iMax / 2, iMax] as tick (tick)}
    <line class="bk-grid" x1={X0} y1={yi(tick)} x2={X1} y2={yi(tick)} />
    <text class="bk-tick-text" x={X0 - 6} y={yi(tick) + 3.5} text-anchor="end">{fmt(tick)}</text>
  {/each}
  <line class="bk-axis" x1={X0} y1={yi(0)} x2={X1} y2={yi(0)} />
  <g clip-path="url(#bk-clip-i)">
    {#if area}<path class="bk-area" class:hl={focus === 'int' || focus === 'q'} d={area} />{/if}
    {#if given === 'i'}<path class="bk-trace bk-given bk-i" d={path(samples, 'i')} />{/if}
    <path class="bk-trace bk-i" d={path(shown, 'i')} />
  </g>
  {#if shownT > 0.9 && Math.abs(dq) > 0.05}
    <text class="bk-area-text" class:hl={focus === 'int' || focus === 'q'} x={x(shownT / 2)} y={dq >= 0 ? yi(0) - 6 : yi(0) + 15} text-anchor="middle"
      >Δq = {fmt(dq)} µC</text
    >
  {/if}

  <!-- Voltage, with the charge on the right: the same curve, C times bigger. -->
  <text class="bk-graph-title bk-v" x={X0} y={V_TOP - 10}>v(t) · waterhoogte (V){given === 'v' ? ' — gegeven' : ''}</text>
  <text class="bk-graph-title bk-q" x={W - 4} y={V_TOP - 10} text-anchor="end">q = C·v (µC)</text>
  {#each [0, 5, 10, 15, 20] as tick (tick)}
    <line class="bk-grid" x1={X0} y1={yv(tick)} x2={X1} y2={yv(tick)} />
    <text class="bk-tick-text" x={X0 - 6} y={yv(tick) + 3.5} text-anchor="end">{tick}</text>
    <text class="bk-tick-text bk-q" x={X1 + 6} y={yv(tick) + 3.5}>{fmt(C * tick)}</text>
  {/each}
  <line class="bk-axis" x1={X0} y1={yv(0)} x2={X1} y2={yv(0)} />
  <line class="bk-start" x1={X0} y1={yv(v0)} x2={X1} y2={yv(v0)} />
  <text class="bk-start-text" x={X1 - 4} y={yv(v0) - 4} text-anchor="end">v(0) = {fmt(v0)} V</text>
  <g clip-path="url(#bk-clip-v)">
    {#if given === 'v'}<path class="bk-trace bk-given bk-v" d={path(samples, 'v')} />{/if}
    <path class="bk-trace bk-v" d={path(shown, 'v')} />
    {#if playT > 0}
      <g class="bk-slope" class:hl={focus === 'rate'}>
        <path class="bk-slope-legs" d="M{tri.x0} {tri.y0} H{tri.x1} V{tri.y1}" />
        <line x1={tri.x0} y1={tri.y0} x2={tri.x1} y2={tri.y1} />
      </g>
    {/if}
  </g>
  {#if playT > 0}
    <!-- Above the triangle, where the trace does not run (it follows the hypotenuse). -->
    <text class="bk-slope-text" class:hl={focus === 'rate'} x={(tri.x0 + tri.x1) / 2} y={Math.max(V_TOP + 12, Math.min(tri.y0, tri.y1) - 9)} text-anchor="middle"
      >dv/dt = {fmt(rate)} V/ms</text
    >
  {/if}

  <!-- Time axis and cursor. -->
  {#each Array.from({ length: T_END + 1 }, (_, k) => k) as t (t)}
    <line class="bk-grid" x1={x(t)} y1={I_TOP} x2={x(t)} y2={I_TOP + H} />
    <line class="bk-grid" x1={x(t)} y1={V_TOP} x2={x(t)} y2={V_TOP + H} />
    <text class="bk-tick-text" x={x(t)} y={V_TOP + H + 16} text-anchor="middle">{t}</text>
  {/each}
  <text class="bk-tick-text" x={X1 + 14} y={V_TOP + H + 16}>t (ms)</text>

  {#if playT > 0}
    <line class="bk-cursor" x1={x(shownT)} y1={I_TOP - 4} x2={x(shownT)} y2={V_TOP + H + 4} />
    <circle class="bk-dot bk-i" cx={x(shownT)} cy={yi(cur.i)} r="4" />
    <circle class="bk-dot bk-v" cx={x(shownT)} cy={yv(cur.v)} r="4" />
    <text class="bk-cursor-text" x={x(shownT)} y={V_TOP + H + 32} text-anchor="middle">t = {fmt(shownT)} ms</text>
  {/if}
</svg>
