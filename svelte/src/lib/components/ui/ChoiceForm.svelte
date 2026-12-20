<script lang="ts">
  import { renderMath } from '../../utils/tex';

  interface Props {
    /** Any value that changes identity when a new problem starts, to clear the choice. */
    resetKey: unknown;
    /** Trusted HTML fragments, like the question. */
    choices: string[];
    disabled: boolean;
    /** Gets the index of the choice as text, so it goes through the same check as a typed number. */
    onSubmit: (raw: string) => void;
  }

  let { resetKey, choices, disabled, onSubmit }: Props = $props();

  const name = $props.id();
  let picked = $state('');

  $effect(() => {
    void resetKey;
    picked = '';
  });
</script>

<form
  class="choice-form"
  onsubmit={(e) => {
    e.preventDefault();
    onSubmit(picked);
  }}
>
  <div class="choice-list">
    {#each choices as c, i (i)}
      <label class="choice" class:picked={picked === String(i)}>
        <input type="radio" {name} value={String(i)} bind:group={picked} {disabled} />
        <span>{@html renderMath(c)}</span>
      </label>
    {/each}
  </div>
  <button class="primary-btn" type="submit" {disabled}>Controleer</button>
</form>
