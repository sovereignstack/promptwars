import { describe, it, expect } from 'vitest';
import { normalizeIngredientName, convertQuantityToBaseUnit, priceIngredient } from './pricing';

describe('Pricing Normalization', () => {
  it('should normalize known keys', () => {
    expect(normalizeIngredientName('onion')).toBe('onion');
    expect(normalizeIngredientName('Onion ')).toBe('onion');
    expect(normalizeIngredientName('green_chilli')).toBe('green_chilli');
  });

  it('should resolve aliases', () => {
    expect(normalizeIngredientName('arhar')).toBe('toor_dal');
    expect(normalizeIngredientName('atta')).toBe('wheat_flour');
    expect(normalizeIngredientName('green chillies')).toBe('green_chilli');
    expect(normalizeIngredientName('yogurt')).toBe('curd');
  });

  it('should fall back to substrings or return clean raw name', () => {
    expect(normalizeIngredientName('red onions')).toBe('onion'); // substring match "onion"
    expect(normalizeIngredientName('unknown_ingredient')).toBe('unknown_ingredient');
  });
});

describe('Unit Conversion', () => {
  it('should convert units to kg', () => {
    expect(convertQuantityToBaseUnit(500, 'g', 'kg')).toBe(0.5);
    expect(convertQuantityToBaseUnit(2, 'kg', 'kg')).toBe(2);
    expect(convertQuantityToBaseUnit(250, 'gm', 'kg')).toBe(0.25);
  });

  it('should convert units to l', () => {
    expect(convertQuantityToBaseUnit(250, 'ml', 'l')).toBe(0.25);
    expect(convertQuantityToBaseUnit(1.5, 'L', 'l')).toBe(1.5);
  });

  it('should convert units to dozen', () => {
    expect(convertQuantityToBaseUnit(6, 'eggs', 'dozen')).toBe(0.5);
    expect(convertQuantityToBaseUnit(1, 'dozen', 'dozen')).toBe(1);
  });

  it('should convert units to item', () => {
    expect(convertQuantityToBaseUnit(3, 'slice', 'item')).toBe(0.2); // 3 / 15
    expect(convertQuantityToBaseUnit(2, 'pieces', 'item')).toBe(2);
  });
});

describe('priceIngredient', () => {
  it('should set cost to 0 for items in pantry', () => {
    const result = priceIngredient({ name: 'onion', quantity: 500, unit: 'g' }, ['onion']);
    expect(result.inPantry).toBe(true);
    expect(result.costInr).toBe(0);
  });

  it('should set cost to 0 for staples', () => {
    const result = priceIngredient({ name: 'cooking_oil', quantity: 250, unit: 'ml' }, []);
    expect(result.isStaple).toBe(true);
    expect(result.costInr).toBe(0);
  });

  it('should calculate catalog item prices correctly', () => {
    // paneer price is 350 per kg. 200g of paneer = 0.2 * 350 = 70.
    const result = priceIngredient({ name: 'paneer', quantity: 200, unit: 'g' }, []);
    expect(result.costInr).toBe(70);
    expect(result.isUnmatched).toBe(false);
  });

  it('should fall back to default price for unmatched items', () => {
    // unmatched item fallback is 80 per kg. 500g of broccoli = 0.5 * 80 = 40.
    const result = priceIngredient({ name: 'broccoli', quantity: 500, unit: 'g' }, []);
    expect(result.costInr).toBe(40);
    expect(result.isUnmatched).toBe(true);
  });
});
