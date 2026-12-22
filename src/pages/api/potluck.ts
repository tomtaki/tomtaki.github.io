import type { APIRoute } from 'astro';
import { addEntry, getBoard, PotluckError, removeEntry, updateEntry } from '../../potluck/store';
import type { Board } from '../../potluck/menu';

export const prerender = false;

const WINDOW_MS = 10 * 60 * 1000;
const MAX_WRITES = 40;
const writes = new Map<string, number[]>();

function checkRate(request: Request) {
  // Railway sets X-Real-IP to the visitor's address.
  const visitor = request.headers.get('x-real-ip') ?? 'local';
  const now = Date.now();
  for (const [key, times] of writes) {
    if (now - times[times.length - 1] > WINDOW_MS) writes.delete(key);
  }
  const recent = (writes.get(visitor) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= MAX_WRITES) {
    throw new PotluckError(429, 'That’s a lot of changes. Try again in a few minutes.');
  }
  writes.set(visitor, [...recent, now]);
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
  });

function respond(work: () => Board): Response {
  try {
    return json(work());
  } catch (error) {
    if (error instanceof PotluckError) return json({ error: error.message }, error.status);
    console.error('potluck', error);
    return json({ error: 'Something went wrong on our end. Try again.' }, 500);
  }
}

const write =
  (apply: (body: Record<string, unknown>) => Board): APIRoute =>
  async ({ request }) => {
    // Requiring JSON means another site can't post here from a guest's browser.
    if (!request.headers.get('content-type')?.startsWith('application/json')) {
      return json({ error: 'Send JSON.' }, 415);
    }
    const text = await request.text();
    let body: unknown;
    try {
      body = JSON.parse(text);
    } catch {
      return json({ error: 'Send JSON.' }, 400);
    }
    if (text.length > 2000 || typeof body !== 'object' || body === null) {
      return json({ error: 'That doesn’t look right.' }, 400);
    }
    return respond(() => {
      checkRate(request);
      return apply(body as Record<string, unknown>);
    });
  };

export const GET: APIRoute = () => respond(getBoard);
export const POST = write((body) => addEntry(body));
export const PUT = write((body) => updateEntry(body.id, body));
export const DELETE = write((body) => removeEntry(body.id));
