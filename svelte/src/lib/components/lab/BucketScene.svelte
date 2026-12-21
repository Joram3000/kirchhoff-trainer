<script lang="ts">
  import { VMAX, type Focus } from '../../lab/bucket';
  import { fmt } from '../../utils/format';
  import BucketShape from './BucketShape.svelte';

  interface Props {
    /** µF */
    C: number;
    /** V, now */
    v: number;
    /** V, at t = 0 */
    v0: number;
    /** V at the bottom of the bucket: below zero for alternating current, where 0 V lies halfway up. */
    vMin?: number;
    /** mA, now */
    i: number;
    focus: Focus | null;
    /** The pump runs but the bucket is full or empty. */
    status: 'vol' | 'leeg' | null;
  }

  let { C, v, v0, vMin = 0, i, focus, status }: Props = $props();

  const W = 480;
  const BOTTOM = 318;
  const KV = 12.5;
  /** SVG units per µF: the width of the bucket is proportional to C. */
  const PER_UF = 20;
  const CX = 245;
  const PIPE_Y = BOTTOM - 16;
  const PUMP_X = 70;

  let width = $derived(PER_UF * C);
  let xl = $derived(CX - width / 2);
  let xr = $derived(CX + width / 2);
  const y = (volt: number) => BOTTOM - (volt - vMin) * KV;
  let rate = $derived(i / C);
  /** Water pumped in since the start, in µC; moves the dots in the pipe, so they travel as far as the water. */
  let pumped = $derived(C * (v - v0));
  let ry = $derived(Math.max(2, Math.min(7, width / 7)));
  /** Rise arrow above the surface, its length growing with dv/dt. */
  let arrowLen = $derived(Math.min(54, Math.abs(rate) * (vMin < 0 ? 5 : 34)));
  let surfaceY = $derived(y(v) - ry - 3);
</script>

<svg class="bk-scene" viewBox="0 0 {W} 370" role="img" aria-label="Een emmer met water als condensator: breedte is C, waterhoogte is v, de pomp is de stroom i">
  <!-- Pump (a current source) and the pipe into the bottom of the bucket. -->
  <g class="bk-pump" class:hl={focus === 'p' || focus === 'rate' || focus === 'int'}>
    <line class="bk-pipe" x1="18" y1={PIPE_Y} x2={PUMP_X - 16} y2={PIPE_Y} />
    <line class="bk-pipe" x1={PUMP_X + 16} y1={PIPE_Y} x2={xl} y2={PIPE_Y} />
    <line class="bk-pipe-water" x1="18" y1={PIPE_Y} x2={PUMP_X - 16} y2={PIPE_Y} />
    <line class="bk-pipe-water" x1={PUMP_X + 16} y1={PIPE_Y} x2={xl} y2={PIPE_Y} />
    <line class="bk-pipe-flow" x1="18" y1={PIPE_Y} x2={xl} y2={PIPE_Y} stroke-dashoffset={(-pumped * 5).toFixed(1)} />
    <circle class="bk-pump-body" cx={PUMP_X} cy={PIPE_Y} r="16" />
    <path class="bk-pump-arrow" d="M {PUMP_X - 9} {PIPE_Y} H {PUMP_X + 5} M {PUMP_X + 1} {PIPE_Y - 5} L {PUMP_X + 9} {PIPE_Y} L {PUMP_X + 1} {PIPE_Y + 5} Z" />
    <text class="bk-dim-text" x={PUMP_X} y={PIPE_Y - 42} text-anchor="middle">pomp</text>
    <text class="bk-label bk-i" x={PUMP_X} y={PIPE_Y - 25} text-anchor="middle">i = {fmt(i)} mA</text>
  </g>

  <BucketShape
    cx={CX}
    bottom={BOTTOM}
    {width}
    kv={KV}
    {v}
    {v0}
    {vMin}
    ticks
    hlWater={focus === 'q'}
    hlAdded={focus === 'int'}
    hlBottom={focus === 'q' || focus === 'rate' || focus === 'int'}
  />

  {#if Math.abs(rate) > 0.005}
    <!-- How fast the level moves: dv/dt. -->
    {@const up = rate > 0}
    {@const start = up ? surfaceY : y(v) + ry + 3}
    {@const tip = up ? start - Math.max(12, arrowLen) : Math.min(BOTTOM - 2, start + Math.max(12, arrowLen))}
    <g class="bk-rise" class:hl={focus === 'rate'}>
      <line x1={CX} y1={start} x2={CX} y2={tip + (up ? 6 : -6)} />
      <path d={up ? `M ${CX - 5} ${tip + 7} L ${CX} ${tip} L ${CX + 5} ${tip + 7} Z` : `M ${CX - 5} ${tip - 7} L ${CX} ${tip} L ${CX + 5} ${tip - 7} Z`} />
    </g>
  {/if}

  {#if Math.abs(v) > 0.4}
    <!-- The water's center of gravity sits at half the height: w = ½·q·v. -->
    <g class="bk-cg" class:hl={focus === 'w'}>
      <circle cx={CX} cy={y(v / 2)} r={focus === 'w' ? 5 : 3.5} />
      {#if focus === 'w' && width >= 50}
        <text x={CX - 9} y={y(v / 2) + 4} text-anchor="end">v/2</text>
      {/if}
    </g>
  {/if}

  <!-- The level and how fast it changes, right of the bucket. -->
  <text class="bk-label bk-v" x={xr + 14} y={y(v) + 4}>v = {fmt(v)} V</text>
  <text class="bk-dim-text" x={xr + 14} y={y(v) + 20}>
    {Math.abs(rate) < 0.005 ? 'staat stil' : `${rate > 0 ? 'stijgt' : 'daalt'} ${fmt(Math.abs(rate))} V/ms`}
  </text>
  {#if Math.abs(v - v0) > 0.6 && width >= 64}
    <text class="bk-start-text" x={xr - 5} y={y(v0) + (v > v0 ? 13 : -5)} text-anchor="end">{vMin < 0 ? 'nulpeil' : 'v(0)'}</text>
  {/if}

  <!-- Bottom area: the capacitance. -->
  <g class="bk-width" class:hl={focus === 'q' || focus === 'rate' || focus === 'int'}>
    <path d="M {xl} {BOTTOM + 13} V {BOTTOM + 23} M {xl} {BOTTOM + 18} H {xr} M {xr} {BOTTOM + 13} V {BOTTOM + 23}" />
    <text x={CX} y={BOTTOM + 40} text-anchor="middle">bodem ↔ C = {fmt(C)} µF</text>
  </g>

  {#if status === 'vol'}
    <g class="bk-spill">
      {#each [0, 1, 2] as k (k)}
        <path d="M {xr + 4 + k * 5} {y(vMin + VMAX) - 2 + k * 16} q 3 5 0 8 q -3 -3 0 -8 Z" />
      {/each}
    </g>
  {/if}
</svg>
