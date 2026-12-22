<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { DISH_MAX, SPOTS, type Board, type Entry, type SpotId } from '../../potluck/menu';
  import Plate from './Plate.svelte';

  let { initial }: { initial: Board } = $props();

  // svelte-ignore state_referenced_locally
  let board = $state(initial);
  let guest = $state('');
  let spot = $state<SpotId | ''>('');
  let dish = $state('');
  let editingId = $state<string | null>(null);
  let confirmingRemove = $state(false);
  let busy = $state(false);
  let message = $state('');
  let failed = $state(false);
  let dishInput: HTMLInputElement | undefined = $state();
  let guestInput: HTMLSelectElement | undefined = $state();

  const limited = SPOTS.filter((s) => s.count !== null);
  // One plate per place on the table: a claimed one holds its dish.
  const plates = $derived(
    limited.flatMap((s) => {
      const taken = board.entries.filter((e) => e.spot === s.id);
      return Array.from({ length: Math.max(s.count!, taken.length) }, (_, i) => ({
        key: `${s.id}-${i}`,
        spot: s,
        entry: taken[i] as Entry | undefined,
      }));
    }),
  );
  const extras = $derived(board.entries.filter((e) => e.spot === 'other'));
  const openCount = $derived(plates.filter((p) => !p.entry).length);
  const isFull = (id: SpotId) => {
    const s = SPOTS.find((x) => x.id === id)!;
    const taken = board.entries.filter((e) => e.spot === id && e.id !== editingId).length;
    return s.count !== null && taken >= s.count;
  };

  async function focusForm() {
    await tick();
    const target = guest ? dishInput : guestInput;
    target?.focus({ preventScroll: true });
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    document
      .getElementById('claim')
      ?.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
  }

  function claim(id: SpotId) {
    if (editingId) resetForm();
    spot = id;
    message = '';
    focusForm();
  }

  function edit(entry: Entry) {
    editingId = entry.id;
    guest = entry.guest;
    spot = entry.spot;
    dish = entry.dish;
    confirmingRemove = false;
    message = '';
    focusForm();
  }

  function resetForm() {
    editingId = null;
    confirmingRemove = false;
    spot = '';
    dish = '';
  }

  async function send(method: 'POST' | 'PUT' | 'DELETE', body: object, done: string) {
    busy = true;
    message = '';
    try {
      const response = await fetch('/api/potluck', {
        method,
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      board = result;
      resetForm();
      failed = false;
      message = done;
    } catch (error) {
      failed = true;
      message =
        error instanceof TypeError || error instanceof SyntaxError
          ? 'That didn’t save. Check your connection and try again.'
          : (error as Error).message;
      // Someone may have taken the spot meanwhile, so show the latest board.
      busy = false;
      refresh();
    } finally {
      busy = false;
    }
  }

  function submit(event: SubmitEvent) {
    event.preventDefault();
    const fields = { guest, spot, dish };
    if (editingId) send('PUT', { id: editingId, ...fields }, 'Your changes are saved.');
    else send('POST', fields, `Thanks, ${guest}! Your dish is on the table.`);
  }

  function remove() {
    if (!confirmingRemove) confirmingRemove = true;
    else send('DELETE', { id: editingId }, 'Removed. That spot is open again.');
  }

  async function refresh() {
    if (busy || document.hidden) return;
    try {
      const response = await fetch('/api/potluck');
      // A save that started meanwhile has newer data than this answer.
      if (response.ok && !busy) board = await response.json();
    } catch {
      // Offline: keep showing what we have.
    }
  }

  onMount(() => {
    const timer = setInterval(refresh, 20_000);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  });
</script>

<section class="table">
  <div class="inner">
    <div class="heading">
      <h2>What’s on the table</h2>
      <p>
        {#if !board.open}
          Here’s what would round out the meal.
        {:else if openCount}
          {openCount} {openCount === 1 ? 'spot' : 'spots'} left. Tap a plate to claim one.
        {:else}
          Every spot is covered. Extras are still welcome.
        {/if}
      </p>
    </div>

    <ul class="plates">
      {#each plates as plate (plate.key)}
        <li>
          {#if plate.entry}
            {@const entry = plate.entry}
            <Plate kind={plate.spot.id} filled />
            <strong>{entry.dish}</strong>
            <span>{entry.guest}</span>
            <button class="edit" onclick={() => edit(entry)}>
              Edit<span class="sr"> {entry.dish}, from {entry.guest}</span>
            </button>
          {:else if board.open}
            <button
              class="open"
              class:chosen={spot === plate.spot.id && !editingId}
              onclick={() => claim(plate.spot.id)}
            >
              <Plate kind={plate.spot.id} claimable />
              <strong>{plate.spot.label}</strong>
              <span>{plate.spot.hint}</span>
            </button>
          {:else}
            <Plate kind={plate.spot.id} />
            <strong>{plate.spot.label}</strong>
            <span>{plate.spot.hint}</span>
          {/if}
        </li>
      {/each}
    </ul>

    {#if extras.length}
      <h3>Also coming</h3>
      <ul class="extras">
        {#each extras as entry (entry.id)}
          <li>
            <div><strong>{entry.dish}</strong> <span>{entry.guest}</span></div>
            <button class="edit" onclick={() => edit(entry)}>
              Edit<span class="sr"> {entry.dish}, from {entry.guest}</span>
            </button>
          </li>
        {/each}
      </ul>
    {/if}
  </div>
</section>

<section class="claim" id="claim">
  <div class="inner">
    {#if board.open}
      <h2>{editingId ? 'Change this dish' : 'What are you bringing?'}</h2>
      <p class="by">
        {editingId ? 'Update it, or remove it to open the spot again.' : 'Please add yours by Tuesday, December 29.'}
      </p>
      <form onsubmit={submit}>
        <label>
          Your name
          <select bind:value={guest} bind:this={guestInput} required>
            <option value="" disabled>Choose your name</option>
            {#each board.guests as name (name)}<option value={name}>{name}</option>{/each}
          </select>
        </label>
        <label>
          Spot
          <select bind:value={spot} required>
            <option value="" disabled>Choose a spot</option>
            {#each SPOTS as s (s.id)}
              <option value={s.id} disabled={isFull(s.id)}>
                {s.label}{isFull(s.id) ? ' (covered)' : ''}
              </option>
            {/each}
          </select>
        </label>
        <label class="wide">
          Your dish
          <input
            type="text"
            bind:value={dish}
            bind:this={dishInput}
            maxlength={DISH_MAX}
            placeholder="Mention nuts, dairy, etc."
            autocomplete="off"
            required
          />
        </label>
        <div class="actions">
          <button class="save" disabled={busy}>
            {busy ? 'Saving…' : editingId ? 'Save changes' : 'Add my dish'}
          </button>
          {#if editingId}
            <button type="button" class="quiet" disabled={busy} onclick={remove}>
              {confirmingRemove ? 'Yes, remove it' : 'Remove'}
            </button>
            <button type="button" class="quiet" disabled={busy} onclick={resetForm}>Cancel</button>
          {/if}
        </div>
      </form>
    {:else}
      <h2>Sign-ups aren’t open here yet</h2>
      <p class="by">For now, reply all to Tom’s email with the dish you’re bringing.</p>
    {/if}
    <p class="message" class:failed role="status">{message}</p>
  </div>
</section>

<style>
  .table {
    background: var(--indigo);
    color: #fff;
    padding-block: 3rem 3.5rem;
  }

  .heading p {
    margin: 0.5rem 0 0;
    font-size: 1.15rem;
  }

  ul {
    list-style: none;
    margin: 0;
    padding: 0;
  }

  .plates {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 2.5rem 1.5rem;
    margin-top: 2.25rem;
  }

  .plates li,
  .open {
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
    line-height: 1.35;
    overflow-wrap: anywhere;
  }

  .open {
    width: 100%;
    background: none;
    border: 0;
    padding: 0;
    color: inherit;
    font: inherit;
    line-height: 1.35;
    cursor: pointer;
  }

  .plates strong {
    margin-top: 0.8rem;
    font-size: 1.1rem;
  }

  .plates li span:not(.sr),
  .extras span:not(.sr) {
    color: #cdd3ee;
  }

  .open:hover strong,
  .open.chosen strong {
    color: var(--gold);
  }

  .open:hover :global(.rim),
  .open.chosen :global(.rim) {
    stroke: var(--gold);
  }

  .table :focus-visible {
    outline-color: var(--gold);
    border-radius: 6px;
  }

  .edit {
    min-height: 44px;
    padding: 0 0.75rem;
    background: none;
    border: 0;
    color: #fff;
    font: inherit;
    font-size: 0.95rem;
    text-decoration: underline;
    text-underline-offset: 0.2em;
    cursor: pointer;
  }

  .edit:hover {
    color: var(--gold);
  }

  h3 {
    margin: 2.5rem 0 0.5rem;
    font-size: 1.15rem;
  }

  .extras li {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 1rem;
    border-top: 1px solid #47528a;
    padding-block: 0.3rem;
    overflow-wrap: anywhere;
  }

  .extras strong {
    margin-right: 0.5rem;
  }

  .claim {
    padding-block: 3rem 2.5rem;
  }

  .by {
    margin: 0.5rem 0 0;
    color: var(--muted);
  }

  form {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 1.25rem;
    max-width: 44rem;
    margin-top: 1.75rem;
  }

  label {
    font-weight: 700;
  }

  .wide,
  .actions {
    grid-column: 1 / -1;
  }

  input,
  select {
    display: block;
    width: 100%;
    height: 3.25rem;
    margin-top: 0.35rem;
    padding-inline: 0.85rem;
    border: 2px solid var(--text);
    border-radius: 8px;
    background: #fff;
    color: var(--text);
    font: inherit;
    font-weight: 500;
  }

  input::placeholder {
    color: var(--muted);
    font-weight: 400;
  }

  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: 0.75rem;
  }

  .save,
  .quiet {
    min-height: 3.25rem;
    padding-inline: 1.5rem;
    border-radius: 8px;
    font: inherit;
    font-weight: 700;
    cursor: pointer;
  }

  .save {
    border: 0;
    background: var(--red);
    color: #fff;
  }

  .save:hover {
    background: var(--accent);
  }

  .quiet {
    border: 2px solid var(--line);
    background: #fff;
    color: var(--text);
  }

  button:disabled {
    opacity: 0.6;
    cursor: default;
  }

  .message {
    min-height: 1.6em;
    margin: 1rem 0 0;
    font-weight: 700;
  }

  .message.failed {
    color: var(--accent);
  }

  .sr {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  @media (max-width: 700px) {
    .plates {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    form {
      grid-template-columns: minmax(0, 1fr);
    }
  }
</style>
