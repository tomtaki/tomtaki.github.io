// What's on the table for the party. Safe to import from the browser: guest
// names are not in here, because this repo is public. They come from the
// POTLUCK_GUESTS variable on the server (see store.ts).

export type SpotId = 'starter' | 'veg' | 'starch' | 'dessert' | 'wine' | 'other';

export interface Spot {
  id: SpotId;
  label: string;
  hint: string;
  /** How many dishes this spot takes. `null` means no limit. */
  count: number | null;
}

export const SPOTS: Spot[] = [
  { id: 'starter', label: 'Appetizer or dip', hint: 'For grazing from 2pm', count: 1 },
  { id: 'veg', label: 'Salad or vegetable', hint: 'Any kind', count: 2 },
  { id: 'starch', label: 'Starch', hint: 'Rolls, pasta salad', count: 2 },
  { id: 'dessert', label: 'Dessert', hint: 'Fruit counts', count: 2 },
  { id: 'wine', label: 'Wine', hint: 'If you’d like some', count: 1 },
  { id: 'other', label: 'Something else', hint: '', count: null },
];

export const HOST_MENU = [
  { name: 'Honey soy chicken wings' },
  { name: 'Miso chili' },
  { name: 'Mashed potatoes' },
  { name: 'Charcuterie board', note: 'prosciutto and cheese' },
  { name: 'White Russians', note: 'contains alcohol and dairy, no virgin version' },
  { name: 'Water and seltzer' },
];

export const DISH_MAX = 80;

export interface Entry {
  id: string;
  guest: string;
  spot: SpotId;
  dish: string;
}

export interface Board {
  /** False when the server has no guest list or nowhere lasting to save. */
  open: boolean;
  guests: string[];
  entries: Entry[];
}
