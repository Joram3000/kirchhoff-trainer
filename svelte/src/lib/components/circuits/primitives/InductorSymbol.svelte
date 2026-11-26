<script lang="ts">
  interface Props {
    cx: number;
    cy: number;
    horizontal: boolean;
    turns: number;
    /** Diameter of one turn. */
    diameter: number;
    accent?: boolean;
  }

  let { cx, cy, horizontal, turns, diameter, accent = false }: Props = $props();

  /** Half-circle humps along the axis: up for a horizontal coil, to the right for a vertical one. */
  let d = $derived.by(() => {
    const r = diameter / 2;
    const half = (turns * diameter) / 2;
    const hump = horizontal ? `a ${r} ${r} 0 0 1 ${diameter} 0` : `a ${r} ${r} 0 0 1 0 ${diameter}`;
    const start = horizontal ? `M ${cx - half} ${cy}` : `M ${cx} ${cy - half}`;
    return `${start} ${Array(turns).fill(hump).join(' ')}`;
  });
</script>

<path class="comp" class:comp-accent={accent} {d} />
