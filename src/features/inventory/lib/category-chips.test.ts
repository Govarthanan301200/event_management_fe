import { describe, expect, it } from 'vitest';
import type { InventoryCategoryChip } from '../api/inventory.schema';
import { CHIP_LIMIT, chipRow, totalItems } from './category-chips';

const category = (id: string, itemCount = 3): InventoryCategoryChip => ({
  id,
  name: id,
  itemCount,
});
const many = Array.from({ length: 12 }, (_, i) => category(`c${String(i + 1)}`));

describe('chipRow (S15 wireframe "+12 more")', () => {
  it('shows a handful and counts the rest behind "+N more"', () => {
    const row = chipRow(many, undefined, false);
    expect(row.shown.map((c) => c.id)).toEqual(['c1', 'c2', 'c3', 'c4', 'c5']);
    expect(row.more).toBe(12 - CHIP_LIMIT);
  });

  it('keeps the chosen chip in view when it is beyond the first few', () => {
    const row = chipRow(many, 'c9', false);
    expect(row.shown.map((c) => c.id)).toEqual(['c1', 'c2', 'c3', 'c4', 'c5', 'c9']);
    expect(row.more).toBe(6);
  });

  it('shows everything once expanded, or when only one would hide', () => {
    expect(chipRow(many, undefined, true)).toEqual({ shown: many, more: 0 });
    const six = many.slice(0, 6);
    expect(chipRow(six, undefined, false)).toEqual({ shown: six, more: 0 });
  });

  it('leaves out empty categories unless one is chosen', () => {
    const list = [category('decor', 4), category('empty', 0), category('lighting', 2)];
    expect(chipRow(list, undefined, false).shown.map((c) => c.id)).toEqual(['decor', 'lighting']);
    expect(chipRow(list, 'empty', false).shown.map((c) => c.id)).toEqual([
      'decor',
      'empty',
      'lighting',
    ]);
  });

  it('counts every visible item for All', () => {
    expect(totalItems([category('a', 4), category('b', 0), category('c', 2)])).toBe(6);
    expect(totalItems([])).toBe(0);
  });
});
