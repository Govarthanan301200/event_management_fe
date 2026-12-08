import type { InventoryCategory } from '../api/inventory-admin.schema';

/** "12 items · 9 shown": what planners see of it, in words. */
export function categoryCounts(
  category: Pick<InventoryCategory, 'itemCount' | 'shownCount'>,
): string {
  if (category.itemCount === 0) return 'No items';
  const items = `${String(category.itemCount)} ${category.itemCount === 1 ? 'item' : 'items'}`;
  return `${items} · ${String(category.shownCount)} shown`;
}
