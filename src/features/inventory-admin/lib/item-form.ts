import { z } from 'zod';
import { formatGrouped, parseRupees } from '@/lib/format';
import { INVENTORY_UNITS, type InventoryItem, type ItemInput } from '../api/inventory-admin.schema';

/** Same limits as the server (spec §16 item fields, decision 2026-11-29). */
export const MAX_RATE = 1_00_00_000;
const rupeesPattern = /^\d{1,3}(,\d{2,3})*$|^\d+$/;

export const itemFormSchema = z.object({
  name: z.string().trim().min(1, 'Enter a name').max(120, 'Keep the name under 120 characters'),
  categoryId: z.string().min(1, 'Choose a category'),
  unit: z.enum(INVENTORY_UNITS),
  specs: z.string().trim().max(200, 'Keep the size or specs under 200 characters'),
  description: z.string().trim().max(500, 'Keep the description under 500 characters'),
  rate: z
    .string()
    .trim()
    .refine((value) => value === '' || rupeesPattern.test(value), 'Use whole rupees, like 1,200')
    .refine(
      (value) => value === '' || (parseRupees(value) ?? 0) <= MAX_RATE,
      'That rate is too large',
    ),
  visible: z.boolean(),
});
export type ItemForm = z.infer<typeof itemFormSchema>;

/** A new item starts hidden (decision 2026-11-29), in the category the list is filtered to. */
export function itemFormDefaults(item: InventoryItem | null, categoryId: string | null): ItemForm {
  return {
    name: item?.name ?? '',
    categoryId: item?.categoryId ?? categoryId ?? '',
    unit: item?.unit ?? 'piece',
    specs: item?.specs ?? '',
    description: item?.description ?? '',
    rate: item?.indicativeRate === null || item === null ? '' : formatGrouped(item.indicativeRate),
    visible: item?.visible ?? false,
  };
}

export function toItemInput(values: ItemForm): ItemInput {
  return {
    name: values.name.trim(),
    categoryId: values.categoryId,
    unit: values.unit,
    specs: values.specs.trim(),
    description: values.description.trim(),
    indicativeRate: parseRupees(values.rate),
    visible: values.visible,
  };
}

/** Only the fields that changed, so a save never rewrites what someone else just edited. */
export function changedFields(before: ItemInput, after: ItemInput): Partial<ItemInput> {
  const change: Partial<ItemInput> = {};
  for (const key of Object.keys(after) as (keyof ItemInput)[]) {
    if (after[key] !== before[key]) Object.assign(change, { [key]: after[key] });
  }
  return change;
}
