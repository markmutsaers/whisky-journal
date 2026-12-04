<script>
  import { listDrams, listEvents, matches, STATUSES } from '../lib/db.js';
  import DramCard from './DramCard.svelte';
  import { go } from '../lib/router.svelte.js';

  let drams = $state([]);
  let events = $state({});
  let q = $state('');
  let status = $state('all');
  let sort = $state('recent');

  $effect(() => {
    listDrams().then((d) => (drams = d));
    listEvents().then((e) => (events = Object.fromEntries(e.map((x) => [x.id, x.name]))));
  });

  const shown = $derived.by(() => {
    const list = drams.filter((d) => matches(d, q) && (status === 'all' || d.status === status));
    return sort === 'score' ? list.sort((a, b) => b.score - a.score) : list;
  });
</script>

<header class="bar"><h1>All drams</h1></header>
<main>
  <input type="search" bind:value={q} placeholder="Search: distillery, cask, notes, tag…" />
  <div class="row" style="margin:.6rem 0;gap:.35rem">
    <button class="chip" class:on={status === 'all'} onclick={() => (status = 'all')}>All</button>
    {#each Object.entries(STATUSES) as [k, v]}
      <button class="chip" class:on={status === k} onclick={() => (status = k)}>{v}</button>
    {/each}
    <span style="flex:1"></span>
    <button class="chip" class:on={sort === 'score'} onclick={() => (sort = sort === 'score' ? 'recent' : 'score')}>★ Best first</button>
  </div>
  <p class="muted small">{shown.length} of {drams.length}</p>
  {#each shown as dram (dram.id)}
    <DramCard {dram} showEvent={events[dram.eventId] ?? ''} />
  {:else}
    <p class="empty">{drams.length ? 'Nothing matches.' : 'Nothing logged yet.'}</p>
  {/each}
</main>
<button class="fab" aria-label="Add dram" onclick={() => go('#/dram/new')}>+</button>
