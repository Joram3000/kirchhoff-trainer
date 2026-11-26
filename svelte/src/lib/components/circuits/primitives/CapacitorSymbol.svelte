<script lang="ts">
  interface Props {
    cx: number;
    cy: number;
    /** True when the leads run left-right, so the plates stand upright. */
    horizontal: boolean;
    /** Distance between the plates. */
    gap: number;
    /** Half a plate's length. */
    plate: number;
    accent?: boolean;
  }

  let { cx, cy, horizontal, gap, plate, accent = false }: Props = $props();
  let g = $derived(gap / 2);
</script>

{#if horizontal}
  <line class="comp plate" class:comp-accent={accent} x1={cx - g} y1={cy - plate} x2={cx - g} y2={cy + plate} />
  <line class="comp plate" class:comp-accent={accent} x1={cx + g} y1={cy - plate} x2={cx + g} y2={cy + plate} />
{:else}
  <line class="comp plate" class:comp-accent={accent} x1={cx - plate} y1={cy - g} x2={cx + plate} y2={cy - g} />
  <line class="comp plate" class:comp-accent={accent} x1={cx - plate} y1={cy + g} x2={cx + plate} y2={cy + g} />
{/if}
