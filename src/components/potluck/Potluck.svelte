<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { DISH_MAX, HOSTS, SECTIONS, type Board, type Entry, type SectionId } from '../../potluck/menu';

  let { initial }: { initial: Board } = $props();

  // svelte-ignore state_referenced_locally
  let board = $state(initial);
  // The one line being filled in: a new dish (no id) or a guest's saved one.
  let editing = $state<{ section: SectionId; id?: string } | null>(null);
  let guest = $state('');
  let dish = $state('');
  let heat = $state(false);
  let hints = $state<SectionId[]>([]);
  let confirmingRemove = $state(false);
  let busy = $state(false);
  let error = $state('');
  let saved = $state<{ section: SectionId; text: string } | null>(null);

  const dishesIn = (id: SectionId) => board.entries.filter((e) => e.section === id);
  const stillNeeded = $derived(
    SECTIONS.flatMap((s) => (s.needed && dishesIn(s.id).length === 0 ? [s.needed] : [])),
  );

  async function openLine(section: SectionId, entry?: Entry) {
    editing = { section, id: entry?.id };
    if (entry) guest = entry.guest;
    dish = entry?.dish ?? '';
    heat = entry?.heat ?? false;
    confirmingRemove = false;
    error = '';
    saved = null;
    await tick();
    document.getElementById(guest ? 'dish' : 'guest')?.focus();
  }

  async function closeLine() {
    const section = editing?.section;
    editing = null;
    await tick();
    document.querySelector<HTMLElement>(`#${section} .add`)?.focus();
  }

  async function send(method: 'POST' | 'PUT' | 'DELETE', body: object, done: string) {
    if (!editing) return;
    const { section } = editing;
    busy = true;
    error = '';
    try {
      const response = await fetch('/api/potluck', {
        method,
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      board = result;
      await closeLine();
      saved = { section, text: done };
    } catch (problem) {
      error =
        problem instanceof TypeError || problem instanceof SyntaxError
          ? 'That didn’t save. Check your connection and try again.'
          : (problem as Error).message;
    } finally {
      busy = false;
    }
  }

  function submit(event: SubmitEvent) {
    event.preventDefault();
    if (!editing) return;
    const fields = { guest, section: editing.section, dish, heat };
    if (editing.id) send('PUT', { id: editing.id, ...fields }, 'Saved. The menu is up to date.');
    else send('POST', fields, `Thanks, ${guest.split(' ')[0]}! You’re on the menu.`);
  }

  function remove() {
    if (!confirmingRemove) confirmingRemove = true;
    else send('DELETE', { id: editing?.id }, 'Removed. Add something else any time.');
  }

  const toggleHint = (id: SectionId) =>
    (hints = hints.includes(id) ? hints.filter((h) => h !== id) : [...hints, id]);

  async function refresh() {
    // Never move the menu around under someone who is typing.
    if (editing || busy || document.hidden) return;
    try {
      const response = await fetch('/api/potluck');
      if (response.ok && !editing && !busy) board = await response.json();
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

{#snippet form()}
  <form onsubmit={submit}>
    <label>
      Your name
      <select id="guest" bind:value={guest} required>
        <option value="" disabled>Pick your name</option>
        {#each board.guests as name (name)}<option value={name}>{name}</option>{/each}
      </select>
    </label>
    <label>
      What are you bringing?
      <input
        id="dish"
        type="text"
        bind:value={dish}
        maxlength={DISH_MAX}
        aria-describedby="dish-hint"
        autocomplete="off"
        required
      />
      <small id="dish-hint">Mention any nuts, dairy or other allergens.</small>
    </label>
    <label class="check">
      <input type="checkbox" bind:checked={heat} />
      Needs reheating
    </label>
    <div class="actions">
      <button class="save" disabled={busy}>{busy ? 'Saving…' : editing?.id ? 'Save changes' : 'Add to the menu'}</button>
      <button type="button" class="quiet" disabled={busy} onclick={closeLine}>Cancel</button>
      {#if editing?.id}
        <button type="button" class="quiet" disabled={busy} onclick={remove}>
          {confirmingRemove ? 'Yes, remove it' : 'Remove'}
        </button>
      {/if}
    </div>
    <p class="error" role="alert">{error}</p>
  </form>
{/snippet}

<section class="field">
  <div class="inner">
    <div class="menu">
      <header>
        <div>
          <h2>The menu</h2>
          <p>
            {#if !board.open}
              Sign-ups open here soon. Until then, reply all to Tom’s email with what you’re bringing.
            {:else}
              Add what you’re bringing by Tuesday, December 29th.
            {/if}
          </p>
        </div>
        {#if board.open}
          {#if stillNeeded.length}
            <div class="needed">
              <h3 class="tag">Still needed</h3>
              <ul>
                {#each stillNeeded as item (item)}<li>{item}</li>{/each}
              </ul>
            </div>
          {:else}
            <p class="needed"><strong>Every course is covered. Extras are always welcome.</strong></p>
          {/if}
        {/if}
      </header>

      {#each SECTIONS as section (section.id)}
        {@const dishes = dishesIn(section.id)}
        <section class="course" id={section.id}>
          <h3>{section.label}</h3>
          <div>
            <ul>
              {#each section.ours as item (item.name)}
                <li class="line">
                  <span class="dish">{item.name}</span>
                  <span class="dots"></span>
                  <span class="who">{HOSTS}</span>
                </li>
                {#if item.note}<li class="note"><small>{item.note}</small></li>{/if}
              {/each}
              {#each dishes as entry (entry.id)}
                <li>
                  {#if editing?.id === entry.id}
                    {@render form()}
                  {:else}
                    <button class="line" onclick={() => openLine(section.id, entry)}>
                      <span class="dish">
                        {entry.dish}{#if entry.heat}<small>Needs reheating</small>{/if}
                      </span>
                      <span class="dots"></span>
                      <span class="who">{entry.guest}<small class="edit">Edit</small></span>
                    </button>
                  {/if}
                </li>
              {/each}
              {#if editing && !editing.id && editing.section === section.id}
                <li>{@render form()}</li>
              {:else if section.open && dishes.length === 0}
                <li>
                  <div class="spot">
                    <span class="tag">{section.open.label}</span>
                    {#if board.open}
                      <button class="link add" onclick={() => openLine(section.id)}>
                        {section.open.add}
                      </button>
                    {/if}
                    <button
                      class="hint"
                      aria-expanded={hints.includes(section.id)}
                      aria-controls={`${section.id}-hint`}
                      onclick={() => toggleHint(section.id)}
                    >
                      Suggestions
                    </button>
                    <p id={`${section.id}-hint`} hidden={!hints.includes(section.id)}>
                      {section.open.suggestion}
                    </p>
                  </div>
                </li>
              {:else if board.open}
                <li><button class="another add" onclick={() => openLine(section.id)}>
                  Add another {section.another}
                </button></li>
              {/if}
            </ul>
            {#if section.banner}
              <p class="banner"><strong>{section.banner.title}</strong> {section.banner.text}</p>
            {/if}
            <p class="saved" role="status">{saved?.section === section.id ? saved.text : ''}</p>
          </div>
        </section>
      {/each}
    </div>
  </div>
</section>

<style>
  .field {
    background: var(--red);
    padding-block: 2rem clamp(2.5rem, 6vw, 5rem);
  }

  .menu {
    background: var(--paper);
    padding: clamp(2rem, 5vw, 4rem) clamp(1.25rem, 5vw, 4rem);
    outline: 1px solid var(--ink);
    outline-offset: clamp(-1rem, -1.6vw, -0.5rem);
  }

  header {
    display: grid;
    /* Same columns as the courses below, so the list lines up with the dishes. */
    grid-template-columns: minmax(0, 1fr) minmax(0, 2.2fr);
    align-items: first baseline;
    gap: 0 3rem;
  }

  header p {
    margin: 0.75rem 0 0;
    max-width: 36rem;
    font-size: 1.1rem;
  }

  .needed {
    margin: 0;
    font-size: 1.1rem;
  }

  .banner {
    margin: 0.6rem 0 0;
    padding: 0.85rem 1rem;
    background: #dcd5c5;
  }

  .needed ul {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0.25rem 1.5rem;
    margin-top: 0.75rem;
    padding-left: 1.25rem;
    list-style: disc;
  }

  .course {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 2.2fr);
    gap: 0.75rem 3rem;
    margin-top: 2.25rem;
    border-top: 1.5px solid var(--ink);
    padding-top: 1.1rem;
  }

  h3 {
    margin: 0;
    font-family: var(--font-display);
    font-size: 1.75rem;
    font-weight: 400;
    line-height: 1.1;
    letter-spacing: -0.02em;
  }

  ul {
    list-style: none;
    margin: 0;
    padding: 0;
  }

  button {
    font: inherit;
    color: inherit;
    cursor: pointer;
  }

  .line {
    display: flex;
    align-items: baseline;
    gap: 0.5rem;
    width: 100%;
    min-height: 44px;
    padding: 0.4rem 0;
    border: 0;
    background: none;
    text-align: left;
    line-height: 1.35;
  }

  .dish {
    font-size: 1.2rem;
    font-weight: 600;
    overflow-wrap: anywhere;
  }

  .dots {
    flex: 1 1 1.25rem;
    min-width: 1.25rem;
    border-bottom: 2px dotted var(--muted);
  }

  .who {
    flex: none;
    text-align: right;
  }

  small {
    display: block;
    font-size: 0.92rem;
    font-weight: 400;
    color: var(--muted);
  }

  .note {
    margin: -0.65rem 0 0.5rem;
  }

  #dish-hint {
    margin-top: 0.4rem;
  }

  .edit {
    text-decoration: underline;
    text-underline-offset: 0.2em;
  }

  .line:hover .edit,
  .another:hover {
    color: var(--accent);
  }

  .spot {
    margin-block: 0.4rem;
    display: grid;
    grid-template:
      'tag tag'
      'add hint'
      'text text' / 1fr auto;
    column-gap: 1rem;
    padding: 0.85rem 1rem 0.35rem;
    border: 1.5px dashed var(--ink);
  }

  .tag {
    width: fit-content;
    padding: 0.1rem 0.5rem;
    background: #dcd5c5;
    font-family: inherit;
    font-size: 0.8rem;
    font-weight: 500;
    line-height: 1.5;
    letter-spacing: normal;
  }

  .spot .tag {
    grid-area: tag;
    align-self: center;
  }

  .link {
    grid-area: add;
    min-height: 44px;
    padding: 0;
    border: 0;
    background: none;
    color: var(--accent);
    font-size: 1.15rem;
    font-weight: 700;
    text-align: left;
    text-decoration: underline;
    text-underline-offset: 0.2em;
  }

  .link:hover {
    text-decoration-thickness: 3px;
  }

  .hint {
    grid-area: hint;
    display: flex;
    align-items: center;
    gap: 0.5rem;
    min-height: 44px;
    padding: 0;
    border: 0;
    background: none;
    color: var(--muted);
  }

  .hint::after {
    content: '';
    width: 0.5rem;
    height: 0.5rem;
    margin-top: -0.25rem;
    border: solid currentColor;
    border-width: 0 1.5px 1.5px 0;
    transform: rotate(45deg);
  }

  .hint[aria-expanded='true']::after {
    margin-top: 0.25rem;
    transform: rotate(225deg);
  }

  .hint:hover {
    color: var(--ink);
  }

  .spot p {
    grid-area: text;
    margin: 0 0 0.4rem;
  }

  .another {
    min-height: 44px;
    padding: 0;
    border: 0;
    background: none;
    text-decoration: underline;
    text-underline-offset: 0.2em;
  }

  form {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1.6fr);
    gap: 1rem;
    margin-block: 0.4rem;
    padding: 1rem;
    border: 1.5px solid var(--ink);
    background: #f8f6f0;
  }

  label {
    font-weight: 700;
  }

  input[type='text'],
  select {
    display: block;
    width: 100%;
    height: 3rem;
    margin-top: 0.3rem;
    padding-inline: 0.75rem;
    border: 1.5px solid var(--ink);
    border-radius: 0;
    background: #fff;
    color: var(--ink);
    font: inherit;
    font-weight: 500;
  }

  .check {
    grid-column: 1 / -1;
    display: flex;
    align-items: center;
    gap: 0.65rem;
    min-height: 44px;
    font-weight: 500;
    cursor: pointer;
  }

  .check input {
    flex: none;
    width: 1.5rem;
    height: 1.5rem;
    margin: 0;
    accent-color: var(--ink);
  }

  .actions,
  .error {
    grid-column: 1 / -1;
  }

  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: 0.6rem;
  }

  .save,
  .quiet {
    min-height: 3rem;
    padding-inline: 1.25rem;
    border: 1.5px solid var(--ink);
    background: none;
    font-weight: 700;
  }

  .save {
    background: var(--ink);
    color: var(--paper);
  }

  .save:hover {
    background: var(--accent);
  }

  button:disabled {
    opacity: 0.6;
    cursor: default;
  }

  .error,
  .saved {
    margin: 0;
    font-weight: 700;
  }

  .error {
    color: var(--accent);
  }

  .error:empty,
  .saved:empty {
    height: 0;
  }

  .error:empty {
    margin-top: -1rem;
  }

  @media (max-width: 700px) {
    header {
      grid-template-columns: minmax(0, 1fr);
      gap: 1.5rem;
    }

    .needed ul {
      grid-template-columns: minmax(0, 1fr);
    }

    /* The link needs the full width here, so suggestions sit beside the tag. */
    .spot {
      grid-template-areas: 'tag hint' 'add add' 'text text';
      padding-top: 0.25rem;
    }

    .dish {
      font-size: 1.1rem;
    }

    .line {
      gap: 0.35rem;
    }

    .save,
    .quiet {
      padding-inline: 0.85rem;
    }

    .course,
    form {
      grid-template-columns: minmax(0, 1fr);
    }
  }
</style>
