<script lang="ts">
  import type { PeriodId } from '../../types';

  interface Props {
    period: PeriodId;
  }

  let { period }: Props = $props();
</script>

<p class="legend">
  {#if period === 'neta'}
    <span><span class="legend-dot cap"></span>Condensator</span>
    <span><span class="legend-dot ind"></span>Spoel</span>
    <span><span class="legend-dot ac"></span>Wisselstroom</span>
  {:else}
    <span><span class="legend-dot kcl"></span>KCL</span>
    <span><span class="legend-dot kvl"></span>KVL</span>
    <span><span class="legend-dot mixed"></span>KCL + KVL</span>
    <span><span class="legend-dot theorem"></span>Netwerktheorema</span>
  {/if}
</p>
