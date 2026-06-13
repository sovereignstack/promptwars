import { describe, it, expect } from 'vitest';
import { optimizeBudget } from './budget';

describe('Budget Optimization Engine', () => {
  it('should pass unchanged if within budget', () => {
    const meals = [
      {
        slot: 'lunch' as const,
        name: 'Paneer Makhani',
        servings: 2,
        prepTimeMin: 30,
        ingredients: [
          { name: 'paneer', quantity: 200, unit: 'g' } // Paneer price: 350/kg -> 70 INR
        ],
        steps: [],
        swaps: []
      }
    ];
    // Budget is 100, cost is 70.
    const result = optimizeBudget(meals, 100, [], 'veg', [], []);
    expect(result.feasible).toBe(true);
    expect(result.totalCostInr).toBe(70);
    expect(result.appliedBudgetSwaps.length).toBe(0);
  });

  it('should apply valid substitutions if over budget', () => {
    const meals = [
      {
        slot: 'dinner' as const,
        name: 'Mutton Curry',
        servings: 2,
        prepTimeMin: 45,
        ingredients: [
          { name: 'mutton', quantity: 500, unit: 'g' } // Mutton price: 750/kg -> 375 INR
        ],
        steps: [],
        swaps: []
      }
    ];
    // Budget is 300, cost is 375.
    // Substitution mutton -> chicken should trigger (chicken price: 240/kg -> 120 INR)
    // We add 'soya_chunks' to allergies to prevent swapping directly to soya chunks (cheaper)
    const result = optimizeBudget(meals, 300, [], 'nonveg', ['soya_chunks'], []);
    expect(result.feasible).toBe(true);
    expect(result.totalCostInr).toBe(120);
    expect(result.appliedBudgetSwaps.length).toBe(1);
    expect(result.appliedBudgetSwaps[0].ingredient).toBe('mutton');
    expect(result.appliedBudgetSwaps[0].alternative).toBe('chicken');
  });

  it('should respect vegetarian restrictions when swapping', () => {
    const meals = [
      {
        slot: 'dinner' as const,
        name: 'Mutton style protein meal',
        servings: 2,
        prepTimeMin: 45,
        ingredients: [
          { name: 'mutton', quantity: 500, unit: 'g' } // Mutton price: 750/kg -> 375 INR
        ],
        steps: [],
        swaps: []
      }
    ];
    // Budget is 200, cost is 375.
    // User is veg. Mutton -> chicken is invalid. So it must swap mutton -> soya_chunks (price: 120/kg -> 60 INR).
    const result = optimizeBudget(meals, 200, [], 'veg', [], []);
    expect(result.feasible).toBe(true);
    expect(result.totalCostInr).toBe(60);
    expect(result.appliedBudgetSwaps.length).toBe(1);
    expect(result.appliedBudgetSwaps[0].alternative).toBe('soya chunks');
  });

  it('should respect allergies and exclusions when swapping', () => {
    const meals = [
      {
        slot: 'dinner' as const,
        name: 'Mutton Curry',
        servings: 2,
        prepTimeMin: 45,
        ingredients: [
          { name: 'mutton', quantity: 500, unit: 'g' } // Mutton price: 750/kg -> 375 INR
        ],
        steps: [],
        swaps: []
      }
    ];
    // Budget is 300, cost is 375.
    // User is allergic to chicken. Mutton -> chicken is invalid.
    // It should fall back to mutton -> soya chunks (60 INR).
    const result = optimizeBudget(meals, 300, [], 'nonveg', ['chicken'], []);
    expect(result.feasible).toBe(true);
    expect(result.totalCostInr).toBe(60);
    expect(result.appliedBudgetSwaps.length).toBe(1);
    expect(result.appliedBudgetSwaps[0].alternative).toBe('soya chunks');
  });
});
