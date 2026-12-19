<script>
  import { listEvents, countDramsPerEvent, EVENT_KINDS } from '../lib/db.js';
  import { go } from '../lib/router.svelte.js';
  import { IN_CLAUDE, CLAUDE_APP_URL, ls } from '../lib/platform.js';

  let events = $state([]);
  let counts = $state({});
  let loaded = $state(false);
  let error = $state('');
  let claudeTip = $state(!IN_CLAUDE && !!CLAUDE_APP_URL && !ls.get('hideClaudeTip'));

  $effect(() => {
    // Inside Claude the data comes over the network: say so when it takes long instead of showing nothing.
    const slow = setTimeout(() => !loaded && (error = 'Your journal can’t be reached yet. Check the connection; it keeps trying.'), 10_000);
    Promise.all([listEvents(), countDramsPerEvent()])
      .then(([e, c]) => {
        events = e;
        counts = c;
        loaded = true;
        error = '';
      })
      .catch((e) => (error = e.message))
      .finally(() => clearTimeout(slow));
    return () => clearTimeout(slow);
  });
  function hideTip() {
    ls.set('hideClaudeTip', '1');
    claudeTip = false;
  }

  const kindIcon = { festival: '🎪', tasting: '🥃', home: '🏠', bar: '🍸', other: '📍' };
  const fmt = (d) => (d ? new Date(d + 'T12:00').toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : '');
</script>

<header class="bar"><h1>Whisky Journal</h1></header>
<main>
  {#if error}<div class="notice">{error}</div>{/if}
  {#if claudeTip}
    <div class="notice small">
      Using Claude? Open the <a href={CLAUDE_APP_URL} target="_blank" rel="noopener">Whisky Journal inside Claude</a>: it reads labels with your own Claude plan.
      <a href="#/settings">How it works</a> · <button class="ghost small" style="padding:0;color:var(--accent)" onclick={hideTip}>Hide</button>
    </div>
  {/if}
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
