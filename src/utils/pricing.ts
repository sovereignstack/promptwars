import { INGREDIENTS, DEFAULT_PRICE_PER_KG } from '../data/ingredients';

const ALIAS_MAP: Record<string, string> = {
  'arhar': 'toor_dal',
  'arhar_dal': 'toor_dal',
  'toor': 'toor_dal',
  'toor_dal': 'toor_dal',
  'yellow_dal': 'toor_dal',
  'moong': 'moong_dal',
  'moong_dal': 'moong_dal',
  'split_moong': 'moong_dal',
  'atta': 'wheat_flour',
  'wheat_flour': 'wheat_flour',
  'flour': 'wheat_flour',
  'semolina': 'rava_semolina',
  'suji': 'rava_semolina',
  'soojy': 'rava_semolina',
  'oil': 'cooking_oil',
  'vegetable_oil': 'cooking_oil',
  'mustard_oil': 'cooking_oil',
  'chilli': 'green_chilli',
  'chili': 'green_chilli',
  'green_chili': 'green_chilli',
  'green_chillies': 'green_chilli',
  'chillies': 'green_chilli',
  'ginger_garlic_paste': 'ginger',
  'ginger_paste': 'ginger',
  'garlic_paste': 'garlic',
  'potato': 'potato',
  'potatoes': 'potato',
  'onion': 'onion',
  'onions': 'onion',
  'tomato': 'tomato',
  'tomatoes': 'tomato',
  'lemon_juice': 'lemon',
  'lime': 'lemon',
  'paneer_cottage_cheese': 'paneer',
  'cottage_cheese': 'paneer',
  'tofu': 'tofu',
  'soya_chunks': 'soya_chunks',
  'soy_chunks': 'soya_chunks',
  'egg': 'eggs',
  'egg_item': 'eggs',
  'turmeric_powder': 'turmeric',
  'chilli_powder': 'chilli_powder',
  'chili_powder': 'chilli_powder',
  'red_chilli_powder': 'chilli_powder',
  'red_chili_powder': 'chilli_powder',
  'sugar': 'sugar',
  'salt': 'salt',
  'cumin_seeds': 'cumin',
  'jeera': 'cumin',
  'mustard_seeds': 'mustard_seeds',
  'rai': 'mustard_seeds',
  'curd': 'curd',
  'yogurt': 'curd',
  'dahi': 'curd',
  'milk': 'milk',
  'spinach': 'spinach',
  'palak': 'spinach',
  'cabbage': 'cabbage',
  'patta_gobhi': 'cabbage',
  'chicken': 'chicken',
  'mutton': 'mutton',
  'lamb': 'mutton'
};

/**
 * Normalizes an ingredient name returned by Gemini to match catalog keys.
 */
export function normalizeIngredientName(name: string): string {
  const clean = name.toLowerCase().trim()
    .replace(/[\s\-\.]+/g, '_')
    .replace(/[^a-z0-9_]/g, '');

  if (INGREDIENTS[clean]) {
    return clean;
  }

  if (ALIAS_MAP[clean]) {
    return ALIAS_MAP[clean];
  }

  // Substring matching: e.g. "red_onion" contains "onion"
  for (const key of Object.keys(INGREDIENTS)) {
    if (clean.includes(key)) {
      return key;
    }
  }

  return clean;
}

/**
 * Converts a quantity from the input unit to the target base unit of the catalog.
 */
export function convertQuantityToBaseUnit(
  quantity: number,
  inputUnit: string,
  baseUnit: 'kg' | 'l' | 'dozen' | 'item'
): number {
  const normUnit = inputUnit.toLowerCase().trim();

  if (baseUnit === 'kg') {
    if (normUnit === 'g' || normUnit === 'gm' || normUnit === 'grams') {
      return quantity / 1000;
    }
    if (normUnit === 'kg' || normUnit === 'kilogram' || normUnit === 'kilograms') {
      return quantity;
    }
  }

  if (baseUnit === 'l') {
    if (normUnit === 'ml' || normUnit === 'milliliter' || normUnit === 'milliliters') {
      return quantity / 1000;
    }
    if (normUnit === 'l' || normUnit === 'liter' || normUnit === 'liters' || normUnit === 'litre' || normUnit === 'litres') {
      return quantity;
    }
  }

  if (baseUnit === 'dozen') {
    if (normUnit === 'dozen') {
      return quantity;
    }
    if (normUnit === 'item' || normUnit === 'piece' || normUnit === 'pieces' || normUnit === 'pcs' || normUnit === 'unit' || normUnit === 'units' || normUnit === 'egg' || normUnit === 'eggs') {
      return quantity / 12;
    }
  }

  if (baseUnit === 'item') {
    if (normUnit === 'slice' || normUnit === 'slices') {
      // Assume 1 loaf has roughly 15 slices
      return quantity / 15;
    }
    if (normUnit === 'item' || normUnit === 'piece' || normUnit === 'pieces' || normUnit === 'pcs' || normUnit === 'unit' || normUnit === 'units' || normUnit === 'loaf' || normUnit === 'loafs') {
      return quantity;
    }
  }

  // Fallback: if input unit is grams but base unit was not found, assume dividing by 1000 is safe
  if (normUnit === 'g' || normUnit === 'gm' || normUnit === 'grams') {
    return quantity / 1000;
  }

  return quantity;
}

export interface InputIngredient {
  name: string;
  quantity: number;
  unit: string;
}

export interface PricedIngredient extends InputIngredient {
  normalizedName: string;
  inPantry: boolean;
  isStaple: boolean;
  costInr: number;
  isUnmatched: boolean;
}

/**
 * Calculates the cost of a single ingredient.
 */
export function priceIngredient(
  ing: InputIngredient,
  pantryKeys: string[]
): PricedIngredient {
  const normName = normalizeIngredientName(ing.name);
  const inPantry = pantryKeys.includes(normName);
  const catalogItem = INGREDIENTS[normName];
  const isStaple = !!catalogItem?.staple;
  
  let costInr = 0;
  let isUnmatched = false;

  if (!inPantry && !isStaple) {
    if (catalogItem) {
      const baseQty = convertQuantityToBaseUnit(ing.quantity, ing.unit, catalogItem.baseUnit);
      costInr = baseQty * catalogItem.price;
    } else {
      // Fallback for unmatched items: assume kg and default price
      isUnmatched = true;
      const baseQty = convertQuantityToBaseUnit(ing.quantity, ing.unit, 'kg');
      costInr = baseQty * DEFAULT_PRICE_PER_KG;
    }
  }

  return {
    ...ing,
    normalizedName: normName,
    inPantry,
    isStaple,
    costInr: Math.round(costInr * 100) / 100, // round to 2 decimals
    isUnmatched
  };
}
