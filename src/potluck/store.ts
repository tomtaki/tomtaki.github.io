import { randomUUID } from 'node:crypto';
import { appendFileSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { DISH_MAX, SECTIONS, type Board, type Entry, type SectionId } from './menu';

// Dishes are saved in one small JSON file on a Railway volume. Every read and
// write is synchronous and the site runs as a single process, so two guests
// saving at once can't overwrite each other. Without a volume the container's disk is
// wiped on each deploy, so sign-ups stay closed rather than lose dishes.

const MAX_ENTRIES = 60;

export class PotluckError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

const dataDir = () =>
  process.env.POTLUCK_DATA_DIR ||
  process.env.RAILWAY_VOLUME_MOUNT_PATH ||
  (import.meta.env.DEV ? '.data' : undefined);

function names(raw = ''): string[] {
  return [...new Set(raw.split(',').map((name) => name.trim()).filter(Boolean))];
}

const guestList = () =>
  names(process.env.POTLUCK_GUESTS ?? (import.meta.env.DEV ? 'Ana, Ben, Chris, Dee' : ''));
const kidList = () =>
  names(process.env.POTLUCK_KIDS ?? (import.meta.env.DEV ? 'Eli, Fay' : ''));

function readEntries(dir: string): Entry[] {
  try {
    return JSON.parse(readFileSync(join(dir, 'potluck.json'), 'utf8'));
  } catch (error) {
    // Only a missing file means "nothing saved yet". Anything else must not be
    // mistaken for an empty board, or the next save would overwrite it.
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return [];
    throw error;
  }
}

function save(dir: string, entries: Entry[], change: object) {
  mkdirSync(dir, { recursive: true });
  // Anyone with the link can edit or remove a dish, so keep a history to undo from.
  appendFileSync(
    join(dir, 'potluck-log.jsonl'),
    JSON.stringify({ at: new Date().toISOString(), ...change }) + '\n',
  );
  const file = join(dir, 'potluck.json');
  writeFileSync(`${file}.tmp`, JSON.stringify(entries, null, 2));
  renameSync(`${file}.tmp`, file);
}

export function getBoard(): Board {
  const dir = dataDir();
  const guests = guestList();
  if (!dir || guests.length === 0) return { open: false, guests: [], kids: [], entries: [] };
  return { open: true, guests, kids: kidList(), entries: readEntries(dir) };
}

function openDir(): string {
  const dir = dataDir();
  if (!dir || guestList().length === 0) {
    throw new PotluckError(503, 'Sign-ups aren’t open yet. Reply all to Tom’s email instead.');
  }
  return dir;
}

function parse(input: unknown): Omit<Entry, 'id'> {
  const { guest, section, dish, heat } = (input ?? {}) as Record<string, unknown>;
  if (typeof guest !== 'string' || !guestList().includes(guest)) {
    throw new PotluckError(400, 'Pick your name from the list.');
  }
  if (!SECTIONS.some((s) => s.id === section)) {
    throw new PotluckError(400, 'Pick a section of the menu.');
  }
  const text = typeof dish === 'string' ? dish.replace(/\s+/g, ' ').trim() : '';
  if (!text) throw new PotluckError(400, 'Tell us what you’re bringing.');
  if (text.length > DISH_MAX) {
    throw new PotluckError(400, `Keep it under ${DISH_MAX} characters.`);
  }
  return { guest, section: section as SectionId, dish: text, heat: heat === true };
}

export function addEntry(input: unknown): Board {
  const dir = openDir();
  const fields = parse(input);
  const entries = readEntries(dir);
  if (entries.length >= MAX_ENTRIES) throw new PotluckError(409, 'The menu is full!');
  const entry = { id: randomUUID(), ...fields };
  save(dir, [...entries, entry], { action: 'add', entry });
  return getBoard();
}

export function updateEntry(id: unknown, input: unknown): Board {
  const dir = openDir();
  const fields = parse(input);
  const entries = readEntries(dir);
  const before = entries.find((e) => e.id === id);
  if (!before) throw new PotluckError(404, 'That dish was already removed.');
  const entry = { id: before.id, ...fields };
  save(dir, entries.map((e) => (e.id === id ? entry : e)), { action: 'update', before, entry });
  return getBoard();
}

export function removeEntry(id: unknown): Board {
  const dir = openDir();
  const entries = readEntries(dir);
  const before = entries.find((e) => e.id === id);
  if (before) save(dir, entries.filter((e) => e.id !== id), { action: 'remove', before });
  return getBoard();
}
