<script>
  import { listEvents, countDramsPerEvent, EVENT_KINDS } from '../lib/db.js';
  import { go } from '../lib/router.svelte.js';

  let events = $state([]);
  let counts = $state({});
  let loaded = $state(false);

  $effect(() => {
    Promise.all([listEvents(), countDramsPerEvent()]).then(([e, c]) => {
      events = e;
      counts = c;
      loaded = true;
    });
  });

  const kindIcon = { festival: '🎪', tasting: '🥃', home: '🏠', bar: '🍸', other: '📍' };
  const fmt = (d) => (d ? new Date(d + 'T12:00').toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : '');
</script>

<header class="bar"><h1>Whisky Journal</h1></header>
<main>
  {#if loaded && events.length === 0}
    <div class="empty stack">
      <p style="font-size:3rem;margin:0">🥃</p>
      <p>No events yet. Create one for your next festival or tasting,<br />or just log a dram you had at home.</p>
      <div class="row" style="justify-content:center">
        <a class="btn primary" href="#/event/new">New event</a>
        <a class="btn" href="#/dram/new">Quick dram</a>
      </div>
    </div>
  {:else}
    {#if counts.null}
      <a class="card" href="#/event/none">
        <div class="thumb">🍶</div>
        <div class="body"><div class="title">Drams without event</div><div class="muted small">{counts.null} dram{counts.null === 1 ? '' : 's'}</div></div>
      </a>
    {/if}
    {#each events as ev (ev.id)}
      <a class="card" href="#/event/{ev.id}">
        <div class="thumb">{kindIcon[ev.kind] ?? '📍'}</div>
        <div class="body">
          <div class="title">{ev.name || 'Untitled event'}</div>
          <div class="muted small">{fmt(ev.date)}{ev.location ? ` · ${ev.location}` : ''} · {EVENT_KINDS[ev.kind]}</div>
          <div class="muted small">{counts[ev.id] || 0} dram{counts[ev.id] === 1 ? '' : 's'}</div>
        </div>
      </a>
    {/each}
  {/if}
</main>
<button class="fab" aria-label="New event" onclick={() => go('#/event/new')}>+</button>
