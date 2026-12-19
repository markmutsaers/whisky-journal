<script>
  import { getEvent, listDrams, EVENT_KINDS } from '../lib/db.js';
  import { exportFile, shareOrDownload } from '../lib/backup.js';
  import { go, back } from '../lib/router.svelte.js';
  import DramCard from './DramCard.svelte';

  let { id } = $props();
  const noEvent = $derived(id === 'none');
  let ev = $state(null);
  let drams = $state([]);
  let sort = $state('recent');

  $effect(() => {
    if (!noEvent) getEvent(id).then((e) => (ev = e));
    listDrams(noEvent ? null : id).then((d) => (drams = d));
  });

  const sorted = $derived(sort === 'score' ? [...drams].sort((a, b) => b.score - a.score) : drams);
  const avg = $derived.by(() => {
    const rated = drams.filter((d) => d.score);
    return rated.length ? (rated.reduce((s, d) => s + d.score, 0) / rated.length / 2).toFixed(1) : null;
  });

  let shareError = $state('');
  async function share() {
    try {
      await shareOrDownload(await exportFile(id));
    } catch (e) {
      shareError = e.message;
    }
  }
</script>

<header class="bar">
  <button class="icon-btn" onclick={() => back()} aria-label="Back">←</button>
  <h1>{noEvent ? 'Drams without event' : ev?.name || '…'}</h1>
  {#if !noEvent}
    <button class="icon-btn" onclick={share} aria-label="Share event" title="Share event with friends">📤</button>
    <a class="icon-btn btn ghost" href="#/event/{id}/edit" aria-label="Edit event">✏️</a>
  {/if}
</header>
<main>
  {#if shareError}<div class="notice">{shareError}</div>{/if}
  {#if ev}
    <p class="muted small" style="margin:.2rem 0 .8rem">
      {EVENT_KINDS[ev.kind]} · {ev.date}{ev.location ? ` · ${ev.location}` : ''}{ev.company ? ` · with ${ev.company}` : ''}
    </p>
    {#if ev.notes}<p>{ev.notes}</p>{/if}
  {/if}

  {#if drams.length}
    <div class="row" style="justify-content:space-between;margin-bottom:.6rem">
      <span class="muted small">{drams.length} dram{drams.length === 1 ? '' : 's'}{avg ? ` · avg ${avg}★` : ''}</span>
      <div class="row">
        <button class="chip" class:on={sort === 'recent'} onclick={() => (sort = 'recent')}>Recent</button>
        <button class="chip" class:on={sort === 'score'} onclick={() => (sort = 'score')}>Best</button>
      </div>
    </div>
    {#each sorted as dram (dram.id)}<DramCard {dram} />{/each}
  {:else}
    <div class="empty">
      <p>No drams yet.</p>
      <p>Tap <b>+</b>, snap the label, and fill in the rest later.</p>
    </div>
  {/if}
</main>
<button class="fab" aria-label="Add dram" onclick={() => go(`#/dram/new${noEvent ? '' : `?event=${id}`}`)}>+</button>
