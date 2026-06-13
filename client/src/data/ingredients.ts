// Indian retail prices per baseUnit. Aisle groups the grocery list. Staples are assumed on-hand.
export const INGREDIENTS: Record<string, {
  price: number;
  baseUnit: 'kg' | 'l' | 'dozen' | 'item';
  aisle: string;
  staple?: boolean;
}> = {
  // Produce
  onion:        { price: 40,  baseUnit: 'kg', aisle: 'Produce' },
  tomato:       { price: 50,  baseUnit: 'kg', aisle: 'Produce' },
  potato:       { price: 35,  baseUnit: 'kg', aisle: 'Produce' },
  spinach:      { price: 40,  baseUnit: 'kg', aisle: 'Produce' },
  cabbage:      { price: 30,  baseUnit: 'kg', aisle: 'Produce' },
  green_chilli: { price: 60,  baseUnit: 'kg', aisle: 'Produce' },
  ginger:       { price: 120, baseUnit: 'kg', aisle: 'Produce' },
  garlic:       { price: 200, baseUnit: 'kg', aisle: 'Produce' },
  lemon:        { price: 5,   baseUnit: 'item', aisle: 'Produce' },
  
  // Grains & Flours
  rice:         { price: 60,  baseUnit: 'kg', aisle: 'Grains' },
  wheat_flour:  { price: 45,  baseUnit: 'kg', aisle: 'Grains' },
  poha:         { price: 55,  baseUnit: 'kg', aisle: 'Grains' },
  rava_semolina:{ price: 50,  baseUnit: 'kg', aisle: 'Grains' },
  bread:        { price: 45,  baseUnit: 'item', aisle: 'Bakery' }, // per loaf
  
  // Pulses
  toor_dal:     { price: 140, baseUnit: 'kg', aisle: 'Pulses' },
  moong_dal:    { price: 120, baseUnit: 'kg', aisle: 'Pulses' },
  chana:        { price: 90,  baseUnit: 'kg', aisle: 'Pulses' },
  rajma:        { price: 130, baseUnit: 'kg', aisle: 'Pulses' },
  
  // Dairy & Protein
  milk:         { price: 60,  baseUnit: 'l', aisle: 'Dairy' },
  curd:         { price: 70,  baseUnit: 'kg', aisle: 'Dairy' },
  paneer:       { price: 350, baseUnit: 'kg', aisle: 'Dairy' },
  eggs:         { price: 80,  baseUnit: 'dozen', aisle: 'Dairy' },
  tofu:         { price: 200, baseUnit: 'kg', aisle: 'Dairy' },
  soya_chunks:  { price: 120, baseUnit: 'kg', aisle: 'Pulses' },
  chicken:      { price: 240, baseUnit: 'kg', aisle: 'Meat' },
  mutton:       { price: 750, baseUnit: 'kg', aisle: 'Meat' },
  
  // Staples (assumed on hand — excluded from budget/buy list by default)
  cooking_oil:  { price: 140, baseUnit: 'l', aisle: 'Staples', staple: true },
  salt:         { price: 20,  baseUnit: 'kg', aisle: 'Staples', staple: true },
  sugar:        { price: 45,  baseUnit: 'kg', aisle: 'Staples', staple: true },
  turmeric:     { price: 250, baseUnit: 'kg', aisle: 'Staples', staple: true },
  chilli_powder:{ price: 300, baseUnit: 'kg', aisle: 'Staples', staple: true },
  cumin:        { price: 400, baseUnit: 'kg', aisle: 'Staples', staple: true },
  mustard_seeds:{ price: 150, baseUnit: 'kg', aisle: 'Staples', staple: true },
};

export const DEFAULT_PRICE_PER_KG = 80; // fallback for unmatched ingredients (flagged)

// budget-swap groups: cheaper alternatives, with diet tags so swaps respect constraints
export const SUBSTITUTIONS: Record<string, { alt: string; tags: string[] }[]> = {
  mutton:  [{ alt: 'chicken', tags: ['nonveg'] }, { alt: 'soya_chunks', tags: ['veg','vegan'] }],
  chicken: [{ alt: 'eggs', tags: ['eggetarian','nonveg'] }, { alt: 'soya_chunks', tags: ['veg','vegan'] }],
  paneer:  [{ alt: 'tofu', tags: ['vegan','veg'] }, { alt: 'chana', tags: ['veg','vegan'] }],
  rajma:   [{ alt: 'chana', tags: ['veg','vegan'] }],
};
