import { describe, expect, it } from 'vitest';
import type { InventoryItem } from '../api/inventory-admin.schema';
import { changedFields, itemFormDefaults, itemFormSchema, toItemInput } from './item-form';
import { rateLabel, visibilityLabel } from './item-labels';
import { categoryCounts } from './category-labels';

const item: InventoryItem = {
  id: 'i1',
  categoryId: 'c1',
  categoryName: 'Chandeliers and Hanging Decor',
  name: 'Crystal chandelier',
  description: null,
  specs: 'Ø 4 ft',
  unit: 'piece',
  indicativeRate: 120000,
  visible: true,
  plannerVisibility: 'shown',
  sortOrder: 0,
  photos: [],
  updatedAt: new Date('2027-02-14T10:00:00Z'),
};

describe('itemFormDefaults', () => {
  it('starts a new item hidden, as a piece, in the filtered category', () => {
    expect(itemFormDefaults(null, 'c9')).toEqual({
      name: '',
      categoryId: 'c9',
      unit: 'piece',
      specs: '',
      description: '',
      rate: '',
      visible: false,
    });
  });

  it('shows a saved rate with Indian grouping', () => {
    expect(itemFormDefaults(item, null).rate).toBe('1,20,000');
  });
});

describe('toItemInput and changedFields', () => {
  it('parses the rate, and an empty rate is none', () => {
    const values = itemFormDefaults(item, null);
    expect(toItemInput(values).indicativeRate).toBe(120000);
    expect(toItemInput({ ...values, rate: '' }).indicativeRate).toBeNull();
  });

  it('sends only what changed', () => {
    const before = toItemInput(itemFormDefaults(item, null));
    const after = toItemInput({
      ...itemFormDefaults(item, null),
      visible: false,
      specs: ' Ø 5 ft ',
    });
    expect(changedFields(before, after)).toEqual({ visible: false, specs: 'Ø 5 ft' });
  });
});

describe('itemFormSchema', () => {
  const valid = itemFormDefaults(item, null);
  it('needs a name and a category', () => {
    expect(itemFormSchema.safeParse({ ...valid, name: '  ' }).success).toBe(false);
    expect(itemFormSchema.safeParse({ ...valid, categoryId: '' }).success).toBe(false);
  });

  it('takes whole rupees only, up to ₹1,00,00,000', () => {
    expect(itemFormSchema.safeParse({ ...valid, rate: '1,200' }).success).toBe(true);
    expect(itemFormSchema.safeParse({ ...valid, rate: '12.50' }).success).toBe(false);
    expect(itemFormSchema.safeParse({ ...valid, rate: '1,00,00,001' }).success).toBe(false);
  });

  it('keeps specs to 200 and the description to 500 characters', () => {
    expect(itemFormSchema.safeParse({ ...valid, specs: 'x'.repeat(201) }).success).toBe(false);
    expect(itemFormSchema.safeParse({ ...valid, description: 'x'.repeat(501) }).success).toBe(
      false,
    );
  });
});

describe('labels', () => {
  it('reads the rate per unit', () => {
    expect(rateLabel(1200, 'piece')).toBe('₹1,200 / piece');
    expect(rateLabel(40, 'sq_ft')).toBe('₹40 / sq ft');
    expect(rateLabel(null, 'set')).toBeNull();
  });

  it('names what planners see', () => {
    expect(visibilityLabel('shown')).toBe('Shown');
    expect(visibilityLabel('hidden')).toBe('Hidden');
    expect(visibilityLabel('category_archived')).toBe('Hidden · category archived');
  });

  it('counts a category’s items', () => {
    expect(categoryCounts({ itemCount: 0, shownCount: 0 })).toBe('No items');
    expect(categoryCounts({ itemCount: 1, shownCount: 0 })).toBe('1 item · 0 shown');
    expect(categoryCounts({ itemCount: 12, shownCount: 9 })).toBe('12 items · 9 shown');
  });
});
