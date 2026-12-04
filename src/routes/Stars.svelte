<script>
  // score: 0..10 in half stars. Interactive when onchange is given.
  let { score = 0, onchange = null } = $props();
  const full = $derived(Math.floor(score / 2));
  const half = $derived(score % 2 === 1);
</script>

{#if onchange}
  <div class="pick" role="radiogroup" aria-label="Score">
    {#each [1, 2, 3, 4, 5] as n}
      <button
        type="button"
        class="star"
        aria-label="{n} stars"
        onclick={() => onchange(score === n * 2 ? n * 2 - 1 : score === n * 2 - 1 ? 0 : n * 2)}
       class:full={score >= n * 2} class:half={score === n * 2 - 1}>★</button>
    {/each}
    <span class="muted small">{score ? `${score / 2} / 5` : 'tap to rate (tap again for ½)'}</span>
  </div>
{:else if score}
  <span class="stars">{'★'.repeat(full)}{half ? '½' : ''}</span>
{/if}

<style>
  .pick { display: flex; align-items: center; gap: .1rem; }
  .star { background: none; border: none; font-size: 2rem; color: var(--line); padding: 0 .15rem; line-height: 1; }
  .star.full { color: var(--accent); }
  .star.half { color: transparent; background: linear-gradient(90deg, var(--accent) 50%, var(--line) 50%); -webkit-background-clip: text; background-clip: text; }
  .muted { margin-left: .5rem; }
</style>
