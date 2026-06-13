import { INGREDIENTS, SUBSTITUTIONS } from '../data/ingredients';
import { normalizeIngredientName, priceIngredient } from './pricing';
import type { PricedIngredient } from './pricing';

export interface SwapRecord {
  ingredient: string;
  alternative: string;
  reason: 'diet' | 'allergy' | 'pantry' | 'budget';
  deltaInr: number;
}

export interface OptimizeBudgetResult {
  meals: {
    slot: 'breakfast' | 'lunch' | 'dinner';
    name: string;
    servings: number;
    prepTimeMin: number;
    ingredients: PricedIngredient[];
    steps: { text: string; timerSeconds: number | null }[];
    swaps: SwapRecord[];
    costInr: number;
  }[];
  totalCostInr: number;
  feasible: boolean;
  appliedBudgetSwaps: SwapRecord[];
}

/**
 * Checks if an alternative is compatible with the user's diet profile.
 */
export function isDietCompatible(altKey: string, tags: string[], diet: string): boolean {
  const normDiet = diet.toLowerCase().trim();

  // Jain diet exclusions (no root vegetables)
  if (normDiet === 'jain') {
    const rootVeg = ['onion', 'garlic', 'potato'];
    if (rootVeg.includes(altKey)) {
      return false;
    }
    return tags.includes('veg') || tags.includes('vegan');
  }

  if (normDiet === 'vegan') {
    return tags.includes('vegan');
  }

  if (normDiet === 'veg') {
    return tags.includes('veg') || tags.includes('vegan');
  }

  if (normDiet === 'eggetarian') {
    return tags.includes('eggetarian') || tags.includes('veg') || tags.includes('vegan');
  }

  return true; // nonveg allows anything
}

/**
 * Deterministically optimizes the budget of the meal plan.
 */
export function optimizeBudget(
  meals: {
    slot: 'breakfast' | 'lunch' | 'dinner';
    name: string;
    servings: number;
    prepTimeMin: number;
    ingredients: { name: string; quantity: number; unit: string }[];
    steps: { text: string; timerSeconds: number | null }[];
    swaps: any[];
  }[],
  budgetInr: number,
  pantryKeys: string[],
  diet: string,
  allergies: string[],
  exclusions: string[]
): OptimizeBudgetResult {
  const normAllergies = allergies.map(a => normalizeIngredientName(a));
  const normExclusions = exclusions.map(e => normalizeIngredientName(e));

  // 1. Initial pricing of meals
  const pricedMeals = meals.map(meal => {
    const pricedIngredients = meal.ingredients.map(ing => priceIngredient(ing, pantryKeys));
    const costInr = pricedIngredients.reduce((sum, ing) => sum + ing.costInr, 0);
    return {
      ...meal,
      ingredients: pricedIngredients,
      swaps: (meal.swaps || []).map((s: any) => ({
        ingredient: s.ingredient,
        alternative: s.alternative,
        reason: s.reason,
        deltaInr: s.deltaInr || 0
      })),
      costInr: Math.round(costInr * 100) / 100
    };
  });

  let totalCostInr = pricedMeals.reduce((sum, meal) => sum + meal.costInr, 0);
  let feasible = totalCostInr <= budgetInr;
  const appliedBudgetSwaps: SwapRecord[] = [];

  if (feasible) {
    return {
      meals: pricedMeals,
      totalCostInr: Math.round(totalCostInr * 100) / 100,
      feasible: true,
      appliedBudgetSwaps
    };
  }

  // 2. Over budget: Perform substitutions
  // Keep looping until budget is met or no further swaps can be made.
  let swapsAvailable = true;

  while (totalCostInr > budgetInr && swapsAvailable) {
    // Find all ingredients in the plan, tracking their positions, costs, and availability of swaps
    const candidates: {
      mealIndex: number;
      ingIndex: number;
      name: string;
      normalizedName: string;
      costInr: number;
      quantity: number;
      unit: string;
      swapOptions: { alt: string; tags: string[] }[];
    }[] = [];

    for (let m = 0; m < pricedMeals.length; m++) {
      for (let i = 0; i < pricedMeals[m].ingredients.length; i++) {
        const ing = pricedMeals[m].ingredients[i];
        if (ing.inPantry || ing.isStaple) continue;

        const options = SUBSTITUTIONS[ing.normalizedName];
        if (options && options.length > 0) {
          candidates.push({
            mealIndex: m,
            ingIndex: i,
            name: ing.name,
            normalizedName: ing.normalizedName,
            costInr: ing.costInr,
            quantity: ing.quantity,
            unit: ing.unit,
            swapOptions: options
          });
        }
      }
    }

    if (candidates.length === 0) {
      swapsAvailable = false;
      break;
    }

    // Sort by cost descending (most expensive first)
    candidates.sort((a, b) => b.costInr - a.costInr);

    let swapMade = false;

    for (const cand of candidates) {
      // Find a valid alternative for this candidate
      // We look for the alternative that is compatible, not in exclusions/allergies, and results in maximum savings
      let bestAlt: string | null = null;
      let bestAltCost = 0;
      let maxSaving = 0;

      for (const opt of cand.swapOptions) {
        const altKey = opt.alt;
        
        // Check diet constraints
        if (!isDietCompatible(altKey, opt.tags, diet)) continue;

        // Check allergies and exclusions
        if (normAllergies.includes(altKey) || normExclusions.includes(altKey)) continue;

        // Calculate cost of the alternative
        const altCatalog = INGREDIENTS[altKey];
        const isAltPantry = pantryKeys.includes(altKey);
        const isAltStaple = !!altCatalog?.staple;

        let altCost = 0;
        if (!isAltPantry && !isAltStaple) {
          if (altCatalog) {
            // Assume 1-to-1 base quantity replacement
            altCost = cand.costInr * (altCatalog.price / (INGREDIENTS[cand.normalizedName]?.price || 1));
          } else {
            altCost = cand.costInr * (80 / (INGREDIENTS[cand.normalizedName]?.price || 1));
          }
        }

        const saving = cand.costInr - altCost;
        if (saving > 0 && saving > maxSaving) {
          maxSaving = saving;
          bestAlt = altKey;
          bestAltCost = altCost;
        }
      }

      if (bestAlt) {
        // Apply swap
        const meal = pricedMeals[cand.mealIndex];
        const ing = meal.ingredients[cand.ingIndex];

        const originalName = ing.name;
        const alternativeName = bestAlt.replace(/_/g, ' ');

        // Update ingredient in meal
        ing.name = alternativeName;
        ing.normalizedName = bestAlt;
        ing.costInr = Math.round(bestAltCost * 100) / 100;
        
        // Recompute meal cost
        const mealCost = meal.ingredients.reduce((sum, item) => sum + item.costInr, 0);
        meal.costInr = Math.round(mealCost * 100) / 100;

        // Record swap record
        const swapRecord: SwapRecord = {
          ingredient: originalName,
          alternative: alternativeName,
          reason: 'budget',
          deltaInr: Math.round(maxSaving * 100) / 100
        };

        meal.swaps.push(swapRecord);
        appliedBudgetSwaps.push(swapRecord);

        // Update overall cost and feasibility
        totalCostInr = pricedMeals.reduce((sum, m) => sum + m.costInr, 0);
        feasible = totalCostInr <= budgetInr;

        swapMade = true;
        break; // break the candidate loop, recompute candidate list
      }
    }

    if (!swapMade) {
      swapsAvailable = false; // no candidate could be swapped
    }
  }

  return {
    meals: pricedMeals,
    totalCostInr: Math.round(totalCostInr * 100) / 100,
    feasible,
    appliedBudgetSwaps
  };
}
