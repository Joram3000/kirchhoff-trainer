<script lang="ts">
  import { richParts } from '../../svg/grid';
  import type { PhasorLayout } from '../../svg/phasor';

  interface Props {
    layout: PhasorLayout;
  }

  let { layout }: Props = $props();

  const HEAD = 9;

  /** The arrowhead as its own triangle, so it takes the phasor's color. */
  function head(x1: number, y1: number, x2: number, y2: number): string {
    const len = Math.hypot(x2 - x1, y2 - y1) || 1;
    const ux = (x2 - x1) / len;
    const uy = (y2 - y1) / len;
    const bx = x2 - ux * HEAD;
    const by = y2 - uy * HEAD;
    return `${x2},${y2} ${bx - uy * 3.8},${by + ux * 3.8} ${bx + uy * 3.8},${by - ux * 3.8}`;
  }
</script>

{#each layout.axes as [x1, y1, x2, y2], i (i)}
  <line class="wave-axis" {x1} {y1} {x2} {y2} />
{/each}
{#each layout.axisLabels as t (t.text)}
  <text class="wave-tick" x={t.x} y={t.y} text-anchor={t.text === 'Re' ? 'start' : 'middle'}>{t.text}</text>
{/each}

{#each layout.arcs as a, i (i)}
  <path class="phasor-arc" d={a.d} />
  <text class="wave-tick" x={a.x} y={a.y} text-anchor={a.anchor}>{a.text}</text>
{/each}

{#each layout.phasors as p, i (i)}
  <g class="phasor phasor-{p.tone}">
    <line x1={p.x1} y1={p.y1} x2={p.x2} y2={p.y2} />
    <polygon points={head(p.x1, p.y1, p.x2, p.y2)} />
    <text x={p.label.x} y={p.label.y} text-anchor={p.label.anchor}
      >{#each richParts(p.label.text) as part, j (j)}{#if part.sub}<tspan baseline-shift="sub" font-size="9">{part.text}</tspan
          >{:else}{part.text}{/if}{/each}</text
    >
  </g>
{/each}
