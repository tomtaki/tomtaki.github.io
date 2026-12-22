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
  open?: { label: string; add: string; suggestion: string; alsoAdd?: string };
  /** How the "Still needed" list names this section. Leave out if it's optional. */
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
    open: {
      label: 'Needed',
      add: 'Add your appetizer or snack',
      suggestion: 'A dip or something to snack on',
    },
    needed: 'Appetizer or snack',
    another: 'appetizer',
  },
  {
    id: 'veg',
    label: 'Salads & vegetables',
    ours: [],
    open: {
      label: 'Needed',
      add: 'Add your salad or vegetable',
      suggestion: 'A green salad or a vegetable dish',
    },
    needed: 'Salad or vegetable',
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
    open: {
      label: 'Needed',
      add: 'Add your side',
      suggestion: 'Rolls, pasta salad or another starch',
    },
    needed: 'Side',
    another: 'side',
  },
  {
    id: 'dessert',
    label: 'Desserts',
    ours: [],
    open: { label: 'Needed', add: 'Add your dessert', suggestion: 'Something sweet, or fruit' },
    needed: 'Dessert',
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
    open: {
      label: 'Wine (optional)',
      add: 'Add your alcoholic drink',
      suggestion: 'Wine, beer or something sparkling',
      alsoAdd: 'Add another drink',
    },
    another: 'drink',
  },
];

export const DISH_MAX = 80;

export interface Entry {
  id: string;
  guest: string;
  section: SectionId;
  dish: string;
  /** True if it needs reheating at the party. */
  heat: boolean;
}

export interface Board {
  /** False when the server has no guest list or nowhere lasting to save. */
  open: boolean;
  /** Adults, who can add dishes. */
  guests: string[];
  kids: string[];
  entries: Entry[];
}
