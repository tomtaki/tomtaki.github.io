// The party menu. Safe to import from the browser: guest names are not in
// here, because this repo is public. They come from the POTLUCK_GUESTS
// variable on the server (see store.ts).

export type SectionId = 'appetizers' | 'veg' | 'protein' | 'sides' | 'dessert' | 'drinks';

export interface Section {
  id: SectionId;
  label: string;
  /** What Tom and Lindsey are making. */
  ours: { name: string; note?: string }[];
  /** The open spot shown until a guest adds a dish. Leave out if none is needed. */
  open?: { ask: string; note: string; needed: boolean };
}

export const HOSTS = 'Tom & Lindsey';

export const SECTIONS: Section[] = [
  {
    id: 'appetizers',
    label: 'Appetizers & snacks',
    ours: [{ name: 'Charcuterie board', note: 'Prosciutto and cheese' }],
    open: { ask: 'A dip or another snack', note: 'At least 1 needed', needed: true },
  },
  {
    id: 'veg',
    label: 'Salad & vegetables',
    ours: [],
    open: { ask: 'A salad or vegetable dish', note: 'At least 1 needed', needed: true },
  },
  {
    id: 'protein',
    label: 'Main protein',
    ours: [{ name: 'Honey soy chicken wings' }, { name: 'Miso chili' }],
  },
  {
    id: 'sides',
    label: 'Sides',
    ours: [{ name: 'Mashed potatoes' }],
    open: { ask: 'Rolls, pasta salad or another starch', note: 'At least 1 needed', needed: true },
  },
  {
    id: 'dessert',
    label: 'Dessert',
    ours: [],
    open: { ask: 'Any dessert', note: 'At least 1 needed', needed: true },
  },
  {
    id: 'drinks',
    label: 'Drinks',
    ours: [
      { name: 'White Russians', note: 'Contains alcohol and dairy, no virgin version' },
      { name: 'Water and seltzer' },
    ],
    open: { ask: 'Wine', note: 'Optional, if you’d like some', needed: false },
  },
];

export const DISH_MAX = 80;

export interface Entry {
  id: string;
  guest: string;
  section: SectionId;
  dish: string;
}

export interface Board {
  /** False when the server has no guest list or nowhere lasting to save. */
  open: boolean;
  guests: string[];
  entries: Entry[];
}
