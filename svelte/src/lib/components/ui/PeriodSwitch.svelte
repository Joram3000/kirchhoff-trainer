<script lang="ts">
  import type { PeriodId } from '../../types';
  import { PERIODS, PERIOD_ORDER } from '../../periods';

  interface Props {
    period: PeriodId;
  }

  let { period }: Props = $props();
</script>

<!-- Real links, so each period has its own address and the back button works; App listens to the hash. -->
<nav class="period-switch" aria-label="Periode">
  {#each PERIOD_ORDER as id (id)}
    <a class="period-link" class:active={id === period} href={PERIODS[id].hash} aria-current={id === period ? 'page' : undefined}>
      <span class="period-name">{PERIODS[id].name}</span>
      <span class="period-scope">{PERIODS[id].scope}</span>
    </a>
  {/each}
</nav>
