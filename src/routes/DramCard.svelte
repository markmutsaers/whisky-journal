<script>
  import { dramTitle, STATUSES } from '../lib/db.js';
  import { blobSrc } from '../lib/image.js';
  import Stars from './Stars.svelte';

  let { dram, showEvent = null } = $props();
  const details = $derived([dram.type, dram.region || dram.country, dram.abv && `${dram.abv}%`, dram.cask].filter(Boolean).join(' · '));
</script>

<a class="card" href="#/dram/{dram.id}">
  {#if dram.thumb}
    <img class="thumb" alt="" use:blobSrc={dram.thumb} />
  {:else}
    <div class="thumb">🥃</div>
  {/if}
  <div class="body">
    <div class="title">{dramTitle(dram)}</div>
    {#if details}<div class="muted small">{details}</div>{/if}
    <div class="row small" style="gap:.4rem;margin-top:.15rem">
      <Stars score={dram.score} />
      {#if dram.status !== 'tasted'}<span class="chip on">{STATUSES[dram.status]}</span>{/if}
      {#if showEvent}<span class="muted">{showEvent}</span>{/if}
    </div>
  </div>
</a>
