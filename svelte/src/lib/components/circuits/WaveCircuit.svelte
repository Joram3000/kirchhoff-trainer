<script lang="ts">
  import { richParts } from '../../svg/grid';
  import type { WaveLayout } from '../../svg/wave';
  import GridCircuit from './GridCircuit.svelte';

  interface Props {
    layout: WaveLayout;
  }

  let { layout }: Props = $props();
</script>

{#snippet rich(text: string, x: number, y: number, cls: string, anchor: 'start' | 'middle' | 'end' = 'start')}
  <text class={cls} {x} {y} text-anchor={anchor}
    >{#each richParts(text) as part, i (i)}{#if part.sub}<tspan baseline-shift="sub" font-size="9">{part.text}</tspan
        >{:else}{part.text}{/if}{/each}</text
  >
{/snippet}

{#if layout.figure}
  <g transform="translate({layout.figure.dx.toFixed(1)} {layout.figure.dy.toFixed(1)})">
    <GridCircuit layout={layout.figure.layout} />
  </g>
{/if}

{#each layout.panels as p, i (i)}
  <!-- Grid lines first, so the trace sits on top. -->
  {#each layout.tTicks as t, j (j)}
    <line class="wave-grid" x1={t.x} y1={p.top} x2={t.x} y2={p.top + p.height} />
  {/each}
  {#each p.yTicks as t, j (j)}
    <line class="wave-grid" x1={layout.x0} y1={t.y} x2={layout.x1} y2={t.y} />
    {@render rich(t.text, layout.x0 - 6, t.y + 4, 'wave-tick', 'end')}
  {/each}
  <line class="wave-axis" x1={layout.x0} y1={p.top} x2={layout.x0} y2={p.top + p.height} />
  {#if p.zeroY !== null}
    <line class="wave-axis" x1={layout.x0} y1={p.zeroY} x2={layout.x1} y2={p.zeroY} />
  {/if}
  {#if p.level}
    <line class="wave-level" x1={layout.x0} y1={p.level.y} x2={layout.x1} y2={p.level.y} />
    {@render rich(p.level.text, layout.x1 - 2, p.level.y - 5, 'wave-level-text', 'end')}
  {/if}
  <path class="wave-trace" d={p.path} />
  {@render rich(p.label.text, p.label.x, p.label.y, 'lbl')}
{/each}

{#each layout.marks as m, i (i)}
  <line class="wave-mark" x1={m.x} y1={m.y0} x2={m.x} y2={m.y1} />
  {#if m.text}
    {@render rich(m.text, m.x, m.textY, 'lbl-target', 'middle')}
  {/if}
{/each}

{#each layout.tTicks as t, i (i)}
  {@render rich(t.text, t.x, layout.tickY, 'wave-tick', 'middle')}
{/each}
{@render rich(layout.tLabel.text, layout.tLabel.x, layout.tLabel.y, 'wave-tick', 'end')}
