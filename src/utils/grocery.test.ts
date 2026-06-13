import { describe, it, expect } from 'vitest';
import { buildGroceryList } from './grocery';

describe('Grocery Builder', () => {
  it('should skip pantry items and record staples separately', () => {
    const meals = [
      {
        ingredients: [
          { name: 'onion', quantity: 200, unit: 'g' }, // in pantry
          { name: 'paneer', quantity: 250, unit: 'g' }, // buy
          { name: 'cooking_oil', quantity: 30, unit: 'ml' } // staple
        ]
      }
    ];
    const pantry = ['onion'];

    const result = buildGroceryList(meals, pantry);
    
    // Check that onion is skipped
    const produceAisle = result.aisles.find(a => a.aisleName === 'Produce');
    expect(produceAisle).toBeUndefined();

    // Check that paneer is in Dairy aisle
    const dairyAisle = result.aisles.find(a => a.aisleName === 'Dairy');
    expect(dairyAisle).toBeDefined();
    expect(dairyAisle!.items[0].name).toBe('paneer');

    // Check that cooking_oil is in staples
    expect(result.staplesToCheck).toContain('cooking oil');
  });

  it('should group items by aisle and sort alphabetically', () => {
    const meals = [
      {
        ingredients: [
          { name: 'onion', quantity: 200, unit: 'g' },
          { name: 'tomato', quantity: 150, unit: 'g' }
        ]
      }
    ];
    const result = buildGroceryList(meals, []);
    
    const produceAisle = result.aisles.find(a => a.aisleName === 'Produce');
    expect(produceAisle).toBeDefined();
    expect(produceAisle!.items.length).toBe(2);
    // alphabetical sort
    expect(produceAisle!.items[0].name).toBe('onion');
    expect(produceAisle!.items[1].name).toBe('tomato');
  });

  it('should round up to pack size and compute leftovers', () => {
    const meals = [
      {
        ingredients: [
          // Paneer has pack size 0.2 kg (200g). We need 250g. We must buy 2 packs (400g). Leftovers = 150g.
          { name: 'paneer', quantity: 250, unit: 'g' },
          // Eggs has pack size 0.5 dozen (6 eggs). We need 3 eggs (0.25 dozen). We must buy 6 eggs (0.5 dozen). Leftovers = 3 eggs.
          { name: 'eggs', quantity: 3, unit: 'pcs' }
        ]
      }
    ];
    const result = buildGroceryList(meals, []);
    const dairyAisle = result.aisles.find(a => a.aisleName === 'Dairy');
    
    const paneerItem = dairyAisle!.items.find(i => i.name === 'paneer');
    expect(paneerItem!.neededQuantity).toBe(250);
    expect(paneerItem!.neededUnit).toBe('g');
    expect(paneerItem!.purchasedQuantity).toBe(400);
    expect(paneerItem!.purchasedUnit).toBe('g');
    expect(paneerItem!.leftoverQuantity).toBe(150);
    expect(paneerItem!.leftoverUnit).toBe('g');

    const eggsItem = dairyAisle!.items.find(i => i.name === 'eggs');
    expect(eggsItem!.neededQuantity).toBe(3);
    expect(eggsItem!.neededUnit).toBe('pcs');
    expect(eggsItem!.purchasedQuantity).toBe(6);
    expect(eggsItem!.purchasedUnit).toBe('pcs');
    expect(eggsItem!.leftoverQuantity).toBe(3);
    expect(eggsItem!.leftoverUnit).toBe('pcs');
  });
});
