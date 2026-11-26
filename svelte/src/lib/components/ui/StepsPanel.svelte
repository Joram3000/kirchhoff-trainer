<script lang="ts">
  import type { Accent, SolutionFigure } from '../../types';
  import { renderMath } from '../../utils/tex';
  import CircuitDiagram from '../circuits/CircuitDiagram.svelte';

  interface Props {
    /** Any value that changes identity when a new problem starts, to collapse the panel. */
    resetKey: unknown;
    steps: string[];
    forceOpen: boolean;
    /** Drawn under the steps, e.g. the asked waveforms to scale. */
    figure?: SolutionFigure;
    accent?: Accent;
  }

  let { resetKey, steps, forceOpen, figure, accent = 'kcl' }: Props = $props();

  let open = $state(false);

  $effect(() => {
    void resetKey;
    open = false;
  });

  $effect(() => {
    if (forceOpen) open = true;
  });
</script>

<div class="steps-wrap">
  <button class="ghost-btn" type="button" onclick={() => (open = !open)}>
    {open ? 'Verberg uitwerking' : 'Toon uitwerking'}
  </button>
  {#if open}
    <ol class="steps-list">
      {#each steps as step, i (i)}
        <!-- Steps are trusted HTML fragments generated internally (<sub>/<b> and \( TeX \)), never user input. -->
        <li>{@html renderMath(step)}</li>
      {/each}
    </ol>
    {#if figure}
      <figure class="steps-figure circuit-card accent-{accent}">
        <figcaption class="circuit-caption">{figure.caption}</figcaption>
        <CircuitDiagram circuit={figure.circuit} />
      </figure>
    {/if}
  {/if}
</div>
