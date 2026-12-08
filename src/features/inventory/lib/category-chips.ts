import type { InventoryCategoryChip } from '../api/inventory.schema';

/** How many category chips show before "+N more" (the S15 wireframe shows a handful). */
export const CHIP_LIMIT = 5;

export type ChipRow = { shown: InventoryCategoryChip[]; more: number };

/**
 * S15's chip row. Only categories with something to see get a chip (an empty chip would lead
 * nowhere), plus the chosen one whatever its count. Collapsed, the first few show and the
 * chosen chip always stays in view; the rest wait behind "+N more".
 */
export function chipRow(
  categories: readonly InventoryCategoryChip[],
  selectedId: string | undefined,
  expanded: boolean,
): ChipRow {
  const withItems = categories.filter(
    (category) => category.itemCount > 0 || category.id === selectedId,
  );
  // One leftover chip takes the same room as "+1 more": just show it.
  if (expanded || withItems.length <= CHIP_LIMIT + 1) return { shown: withItems, more: 0 };
  const shown = withItems.slice(0, CHIP_LIMIT);
  const selected = withItems.find((category) => category.id === selectedId);
  if (selected && !shown.includes(selected)) shown.push(selected);
  return { shown, more: withItems.length - shown.length };
}

/** The "All" chip's count: every item planners can see. */
export function totalItems(categories: readonly InventoryCategoryChip[]): number {
  return categories.reduce((sum, category) => sum + category.itemCount, 0);
}
