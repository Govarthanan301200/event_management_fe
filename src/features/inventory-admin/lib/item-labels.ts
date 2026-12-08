import { formatINR } from '@/lib/format';
import type { InventoryItem, InventoryUnit } from '../api/inventory-admin.schema';

/** Spec §16 units, as words. */
export const UNIT_LABELS: Record<InventoryUnit, string> = {
  piece: 'piece',
  set: 'set',
  sq_ft: 'sq ft',
  running_ft: 'running ft',
};

/** For the unit choice in the edit panel (sentence case). */
export const UNIT_OPTIONS: { value: InventoryUnit; label: string }[] = [
  { value: 'piece', label: 'Piece' },
  { value: 'set', label: 'Set' },
  { value: 'sq_ft', label: 'Sq ft' },
  { value: 'running_ft', label: 'Running ft' },
];

/** "₹1,200 / piece", or null with no rate. */
export function rateLabel(rate: number | null, unit: InventoryUnit): string | null {
  return rate === null ? null : `${formatINR(rate)} / ${UNIT_LABELS[unit]}`;
}

/** What planners see of the item, in words (status is never colour alone). */
export function visibilityLabel(visibility: InventoryItem['plannerVisibility']): string {
  switch (visibility) {
    case 'shown':
      return 'Shown';
    case 'hidden':
      return 'Hidden';
    case 'category_archived':
      return 'Hidden · category archived';
  }
}
