<script lang="ts">
  import { game } from '../game/state.svelte';
  import { SECONDS_PER_YEAR, START_AGE } from '../game/content';

  const age = (t: number) => `Age ${Math.floor(START_AGE + t / SECONDS_PER_YEAR)}`;
</script>

{#if game.s.mail.length === 0}
  <p class="cat-note">Nothing yet. Word gets around eventually.</p>
{:else}
  <ul class="mail">
    {#each game.s.mail as m, i (m.t + ':' + i)}
      <li><span class="when">{age(m.t)}</span>{m.text}</li>
    {/each}
  </ul>
{/if}
