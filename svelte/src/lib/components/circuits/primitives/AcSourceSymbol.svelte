<script lang="ts">
  interface Props {
    cx: number;
    cy: number;
    r: number;
    accent?: boolean;
  }

  let { cx, cy, r, accent = false }: Props = $props();

  /** One period of a sine across the middle of the circle. */
  let d = $derived.by(() => {
    const a = r * 0.5;
    const b = r * 0.32;
    return `M ${cx - a} ${cy} q ${a / 2} ${-2 * b} ${a} 0 t ${a} 0`;
  });
</script>

<circle class="comp" class:comp-accent={accent} {cx} {cy} {r} />
<path class="comp" class:comp-accent={accent} {d} />
