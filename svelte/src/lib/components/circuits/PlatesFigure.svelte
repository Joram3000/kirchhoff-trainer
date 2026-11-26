<script lang="ts">
  import type { PlatesSpec } from '../../types';
  import { richParts } from '../../svg/grid';
  import { useArrowMarkers } from './primitives/markers';

  interface Props {
    spec: PlatesSpec;
  }

  let { spec }: Props = $props();
  const arrowMarker = useArrowMarkers();

  /** Side view: two plates, the dielectric between them, and the dimensions. */
  const X0 = 60;
  const X1 = 260;
  const CX = (X0 + X1) / 2;
  const TOP = 64;
  const BOT = 136;
  const PLATE = 7;
</script>

{#snippet rich(text: string, x: number, y: number, cls: string, anchor: 'start' | 'middle' | 'end' = 'start')}
  <text class={cls} {x} {y} text-anchor={anchor}
    >{#each richParts(text) as part, i (i)}{#if part.sub}<tspan baseline-shift="sub" font-size="9">{part.text}</tspan
        >{:else}{part.text}{/if}{/each}</text
  >
{/snippet}

<rect class="dielectric" x={X0} y={TOP} width={X1 - X0} height={BOT - TOP} />
<rect class="plate-body" x={X0} y={TOP - PLATE} width={X1 - X0} height={PLATE} rx="1.5" />
<rect class="plate-body" x={X0} y={BOT} width={X1 - X0} height={PLATE} rx="1.5" />
<line class="wire" x1={CX} y1={TOP - PLATE} x2={CX} y2={26} />
<line class="wire" x1={CX} y1={BOT + PLATE} x2={CX} y2={174} />
<circle class="terminal" cx={CX} cy={22} r="4.5" />
<circle class="terminal" cx={CX} cy={178} r="4.5" />

<!-- Plate separation d, with arrowheads at both plates. -->
<g class="arrow-neutral">
  <line x1={X1 + 22} y1={(TOP + BOT) / 2} x2={X1 + 22} y2={TOP + 1} marker-end={arrowMarker(false)} />
  <line x1={X1 + 22} y1={(TOP + BOT) / 2} x2={X1 + 22} y2={BOT - 1} marker-end={arrowMarker(false)} />
</g>
{@render rich(spec.gap, X1 + 30, (TOP + BOT) / 2 + 4, 'lbl')}
{@render rich(spec.dielectric, CX, (TOP + BOT) / 2 + 4, 'lbl', 'middle')}
{@render rich(spec.area, CX, 204, 'lbl', 'middle')}
{#if spec.note}
  {@render rich(spec.note, 16, 30, 'lbl-target')}
{/if}
