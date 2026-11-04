<!-- Arrowhead markers for one diagram; ids come from setArrowMarkers in CircuitDiagram. -->
<script lang="ts">
  import type { ArrowMarkers } from './markers';

  let { ids }: { ids: ArrowMarkers } = $props();
</script>

<defs>
  <marker
    id={ids.neutral}
    viewBox="0 0 10 10"
    refX="7.5"
    refY="5"
    markerWidth="6.5"
    markerHeight="6.5"
    orient="auto-start-reverse"
  >
    <path d="M0,0 L10,5 L0,10 Z" class="arrow-fill-neutral" />
  </marker>
  <marker
    id={ids.accent}
    viewBox="0 0 10 10"
    refX="7.5"
    refY="5"
    markerWidth="6.5"
    markerHeight="6.5"
    orient="auto-start-reverse"
  >
    <path d="M0,0 L10,5 L0,10 Z" class="arrow-fill-accent" />
  </marker>
</defs>
