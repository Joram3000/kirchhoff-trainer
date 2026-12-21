<script lang="ts">
  import { VMAX } from '../../lab/bucket';

  interface Props {
    /** Center of the bottom, in SVG units. */
    cx: number;
    bottom: number;
    /** Width in SVG units; the playgrounds keep it proportional to C. */
    width: number;
    /** SVG units per volt. */
    kv: number;
    /** Water level in V. */
    v: number;
    /** Level at the bottom in V: below zero when the 0 V mark lies halfway up (alternating current). */
    vMin?: number;
    /** Level at the start: a dashed line, with the water pumped in (or out) since then shaded. */
    v0?: number | null;
    /** Scale marks on the left wall, every 2 V, numbered every 4 V. */
    ticks?: boolean;
    /** Stacked layers instead of one body of water, bottom first (the series equivalent: v₁ under v₂). */
    bands?: { v: number; cls: string }[];
    hlWater?: boolean;
    hlAdded?: boolean;
    hlBottom?: boolean;
  }

  let { cx, bottom, width, kv, v, vMin = 0, v0 = null, ticks = false, bands, hlWater = false, hlAdded = false, hlBottom = false }: Props =
    $props();

  let xl = $derived(cx - width / 2);
  let xr = $derived(cx + width / 2);
  /** Depth of the ellipses that make the bucket look round. */
  let ry = $derived(Math.max(2, Math.min(7, width / 7)));
  let rimY = $derived(bottom - VMAX * kv - 8);
  const y = (volt: number) => bottom - (volt - vMin) * kv;

  /** A slab of water from level a to level b (a < b), with a rounded front at the bottom. */
  function slab(a: number, b: number): string {
    const top = y(b);
    if (a <= vMin) return `M ${xl} ${top} L ${xl} ${bottom} A ${width / 2} ${ry} 0 0 0 ${xr} ${bottom} L ${xr} ${top} Z`;
    const low = y(a);
    return `M ${xl} ${top} L ${xl} ${low} A ${width / 2} ${ry} 0 0 0 ${xr} ${low} L ${xr} ${top} Z`;
  }

  let layers = $derived.by(() => {
    if (!bands) return [];
    let base = 0;
    return bands.map((b) => {
      const out = { d: slab(base, base + b.v), cls: b.cls, top: base + b.v };
      base += b.v;
      return out;
    });
  });
  let total = $derived(bands ? bands.reduce((s, b) => s + b.v, 0) : v);
</script>

<g class="bk-bucket">
  <!-- The back of the rim, behind the water. -->
  <path class="bk-rim-back" d="M {xl} {rimY} A {width / 2} {ry} 0 0 1 {xr} {rimY}" />

  {#if bands}
    {#each layers as l, k (k)}
      {#if l.top > 0}<path class="bk-water {l.cls}" d={l.d} />{/if}
    {/each}
  {:else if v > vMin}
    <path class="bk-water" class:hl={hlWater} d={slab(vMin, v)} />
    {#if v0 !== null && v > v0 + 0.01}
      <path class="bk-water-added" class:hl={hlAdded} d={slab(v0, v)} />
    {/if}
  {/if}
  {#if !bands && v0 !== null && v < v0 - 0.01}
    <!-- Pumped out since the start: an empty, dashed band. -->
    <rect class="bk-water-removed" class:hl={hlAdded} x={xl} y={y(v0)} width={width} height={(v0 - v) * kv} />
  {/if}
  {#if total > vMin}
    <ellipse class="bk-surface" class:hl={hlWater} {cx} cy={y(total)} rx={width / 2} {ry} />
  {/if}

  {#if v0 !== null}
    <line class="bk-start" x1={xl} y1={y(v0)} x2={xr} y2={y(v0)} />
  {/if}

  {#if ticks}
    {#each Array.from({ length: VMAX / 2 + 1 }, (_, k) => vMin + k * 2) as volt (volt)}
      <line class="bk-tick" x1={xl} y1={y(volt)} x2={xl + (volt % 4 === 0 ? 8 : 5)} y2={y(volt)} />
      {#if volt % 4 === 0}
        <text class="bk-tick-text" x={xl - 5} y={y(volt) + 3.5} text-anchor="end">{volt < 0 ? '−' : ''}{Math.abs(volt)}{volt === vMin + VMAX || (vMin < 0 && volt === 8) ? ' V' : ''}</text>
      {/if}
    {/each}
  {/if}

  <path class="bk-wall" d="M {xl} {rimY} L {xl} {bottom} A {width / 2} {ry} 0 0 0 {xr} {bottom} L {xr} {rimY}" />
  <path class="bk-floor" class:hl={hlBottom} d="M {xl} {bottom} A {width / 2} {ry} 0 0 0 {xr} {bottom}" />
  <path class="bk-rim" d="M {xl} {rimY} A {width / 2} {ry} 0 0 0 {xr} {rimY}" />
</g>
