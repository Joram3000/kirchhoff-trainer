<script lang="ts">
  import type { Accent } from '../../types';

  interface Props {
    accent: Accent;
  }

  let { accent }: Props = $props();

  const LABELS: Record<Accent, string> = {
    kcl: 'KCL',
    kvl: 'KVL',
    mixed: 'KCL + KVL',
    theorem: 'Netwerktheorema',
    cap: 'Condensator',
    ind: 'Spoel',
    ac: 'Wisselstroom',
  };
</script>

<span class="law-chip law-{accent}">{LABELS[accent]}</span>
