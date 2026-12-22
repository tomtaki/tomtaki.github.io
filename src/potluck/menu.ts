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
  open?: { ask: string; note: string };
  /** How the "Still needed" line names this section. Leave out if it's optional. */
  needed?: string;
  /** Finishes "Add another …" once the section has a dish. */
  another: string;
}

export const HOSTS = 'Tom & Lindsey';

export const SECTIONS: Section[] = [
  {
    id: 'appetizers',
    label: 'Appetizers & snacks',
    ours: [{ name: 'Charcuterie board', note: 'Prosciutto and cheese' }],
    open: { ask: 'A dip or something to snack on', note: 'At least one needed' },
    needed: 'an appetizer',
    another: 'appetizer',
  },
  {
    id: 'veg',
    label: 'Salads & vegetables',
    ours: [],
    open: { ask: 'A salad or vegetable dish', note: 'At least one needed' },
    needed: 'a salad or vegetable',
    another: 'salad or vegetable',
  },
  {
    id: 'protein',
    label: 'Mains',
    ours: [{ name: 'Honey soy chicken wings' }, { name: 'Miso chili' }],
    another: 'main',
  },
  {
    id: 'sides',
    label: 'Sides',
    ours: [{ name: 'Mashed potatoes' }],
    open: { ask: 'Rolls, pasta salad or another starch', note: 'At least one needed' },
    needed: 'a side',
    another: 'side',
  },
  {
    id: 'dessert',
    label: 'Desserts',
    ours: [],
    open: { ask: 'Something sweet', note: 'At least one needed' },
    needed: 'a dessert',
    another: 'dessert',
  },
  {
    id: 'drinks',
    label: 'Drinks',
    ours: [
      {
        name: 'White Russians',
        note: 'Lindsey’s signature cocktail. Vodka, coffee liqueur and cream, so grown-ups only.',
      },
      { name: 'Water and seltzer' },
    ],
    open: { ask: 'Wine, if you’d like some', note: 'Optional' },
    another: 'drink',
  },
];

export const DISH_MAX = 80;

export interface Entry {
  id: string;
  guest: string;
  section: SectionId;
  dish: string;
  /** True if it needs the oven or reheating. */
  heat: boolean;
}

export interface Board {
  /** False when the server has no guest list or nowhere lasting to save. */
  open: boolean;
  guests: string[];
  entries: Entry[];
}
