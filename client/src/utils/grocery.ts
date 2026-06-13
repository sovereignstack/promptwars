import { INGREDIENTS } from '../data/ingredients';
import { normalizeIngredientName, convertQuantityToBaseUnit } from './pricing';

export interface GroceryItem {
  name: string;
  neededQuantity: number;
  neededUnit: string;
  purchasedQuantity: number;
  purchasedUnit: string;
  leftoverQuantity: number;
  leftoverUnit: string;
  costInr: number;
}

export interface AisleGroup {
  aisleName: string;
  items: GroceryItem[];
}

export interface GroceryListResult {
  aisles: AisleGroup[];
  staplesToCheck: string[];
  totalCostInr: number;
}

/**
 * Returns the pack size in base units for a normalized ingredient key.
 */
export function getPackSize(key: string, baseUnit: 'kg' | 'l' | 'dozen' | 'item'): number {
  if (key === 'eggs') return 0.5; // half dozen (6 eggs)
  if (key === 'milk') return 0.5; // 500 ml
  if (key === 'paneer' || key === 'tofu') return 0.2; // 200g
  if (key === 'soya_chunks') return 0.1; // 100g
  if (key === 'chicken' || key === 'mutton') return 0.25; // 250g
  
  if (baseUnit === 'kg') {
    const isProduce = INGREDIENTS[key]?.aisle === 'Produce';
    return isProduce ? 0.25 : 0.5; // 250g for fresh produce, 500g for grains/pulses
  }
  
  return 1.0; // 1 item (bread loaf, lemon)
}

/**
 * Compiles a grocery buy list and a checklist of staples.
 */
export function buildGroceryList(
  meals: { ingredients: { name: string; quantity: number; unit: string }[] }[],
  pantryKeys: string[]
): GroceryListResult {
  const totals: Record<string, { totalQty: number; unit: string }> = {};
  const staplesSet = new Set<string>();

  // Aggregate ingredient requirements
  for (const meal of meals) {
    for (const ing of meal.ingredients) {
      const normName = normalizeIngredientName(ing.name);
      const catalogItem = INGREDIENTS[normName];
      const isStaple = !!catalogItem?.staple;

      if (isStaple) {
        staplesSet.add(normName);
        continue;
      }

      // Skip if already in pantry
      if (pantryKeys.includes(normName)) {
        continue;
      }

      // Convert quantity to catalog base unit
      const baseUnit = catalogItem?.baseUnit || 'kg';
      const baseQty = convertQuantityToBaseUnit(ing.quantity, ing.unit, baseUnit);

      if (!totals[normName]) {
        totals[normName] = { totalQty: 0, unit: baseUnit };
      }
      totals[normName].totalQty += baseQty;
    }
  }

  const aisleMap: Record<string, GroceryItem[]> = {};
  let totalCostInr = 0;

  // Process aggregates into items with leftovers
  for (const [normName, data] of Object.entries(totals)) {
    const catalogItem = INGREDIENTS[normName];
    const price = catalogItem ? catalogItem.price : 80; // default price fallback
    const baseUnit = data.unit as 'kg' | 'l' | 'dozen' | 'item';
    const packSize = getPackSize(normName, baseUnit);

    // Round UP to nearest packet size
    const purchasedQtyBase = Math.ceil(data.totalQty / packSize) * packSize;
    const leftoverQtyBase = Math.max(0, purchasedQtyBase - data.totalQty);
    const cost = purchasedQtyBase * price;
    totalCostInr += cost;

    // Convert back to human-readable units for presentation (g/ml instead of kg/l)
    let neededDispQty = data.totalQty;
    let neededDispUnit: string = baseUnit;
    let purchasedDispQty = purchasedQtyBase;
    let purchasedDispUnit: string = baseUnit;
    let leftoverDispQty = leftoverQtyBase;
    let leftoverDispUnit: string = baseUnit;

    if (baseUnit === 'kg') {
      neededDispQty = Math.round(data.totalQty * 1000);
      neededDispUnit = 'g';
      purchasedDispQty = Math.round(purchasedQtyBase * 1000);
      purchasedDispUnit = 'g';
      leftoverDispQty = Math.round(leftoverQtyBase * 1000);
      leftoverDispUnit = 'g';
    } else if (baseUnit === 'l') {
      neededDispQty = Math.round(data.totalQty * 1000);
      neededDispUnit = 'ml';
      purchasedDispQty = Math.round(purchasedQtyBase * 1000);
      purchasedDispUnit = 'ml';
      leftoverDispQty = Math.round(leftoverQtyBase * 1000);
      leftoverDispUnit = 'ml';
    } else if (baseUnit === 'dozen') {
      neededDispQty = Math.round(data.totalQty * 12);
      neededDispUnit = 'pcs';
      purchasedDispQty = Math.round(purchasedQtyBase * 12);
      purchasedDispUnit = 'pcs';
      leftoverDispQty = Math.round(leftoverQtyBase * 12);
      leftoverDispUnit = 'pcs';
    }

    const aisle = catalogItem ? catalogItem.aisle : 'Other';
    if (!aisleMap[aisle]) {
      aisleMap[aisle] = [];
    }

    aisleMap[aisle].push({
      name: catalogItem ? normName.replace(/_/g, ' ') : normName,
      neededQuantity: neededDispQty,
      neededUnit: neededDispUnit,
      purchasedQuantity: purchasedDispQty,
      purchasedUnit: purchasedDispUnit,
      leftoverQuantity: leftoverDispQty,
      leftoverUnit: leftoverDispUnit,
      costInr: Math.round(cost * 100) / 100,
    });
  }

  // Convert map to array sorted by aisle name
  const aisles = Object.entries(aisleMap).map(([aisleName, items]) => ({
    aisleName,
    items: items.sort((a, b) => a.name.localeCompare(b.name)),
  })).sort((a, b) => a.aisleName.localeCompare(b.aisleName));

  return {
    aisles,
    staplesToCheck: Array.from(staplesSet).map(s => s.replace(/_/g, ' ')),
    totalCostInr: Math.round(totalCostInr * 100) / 100,
  };
}
