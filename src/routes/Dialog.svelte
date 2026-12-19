<script>
  import { dialog, close } from '../lib/dialog.svelte.js';
  let field = $state();
  $effect(() => {
    if (dialog.open) queueMicrotask(() => field?.focus());
  });
  function ok() {
    close(dialog.input === null ? true : dialog.input);
  }
</script>

{#if dialog.open}
  <div class="backdrop" role="presentation" onclick={(e) => e.target === e.currentTarget && close(dialog.input === null ? false : null)}>
    <form class="box card" role="dialog" aria-modal="true" aria-label={dialog.message} onsubmit={(e) => (e.preventDefault(), ok())}>
      <p>{dialog.message}</p>
      {#if dialog.input !== null}
        <textarea bind:this={field} bind:value={dialog.input} rows="3" placeholder={dialog.placeholder}></textarea>
      {/if}
      <div class="row end">
        <button type="button" onclick={() => close(dialog.input === null ? false : null)}>Cancel</button>
        <button type="submit" class={dialog.danger ? 'danger' : 'primary'}>{dialog.okLabel}</button>
      </div>
    </form>
  </div>
{/if}

<style>
  .backdrop { position: fixed; inset: 0; background: rgba(0, 0, 0, .6); display: grid; place-items: center; z-index: 50; padding: 1rem; }
  .box { width: min(100%, 26rem); display: grid; gap: .7rem; }
  .box p { margin: 0; }
  .end { justify-content: flex-end; }
  textarea { width: 100%; }
</style>
