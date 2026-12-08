import { z } from 'zod';

// Mirrors Backend/src/modules/inventory/inventory.schema.ts (planner reads, S15).

/** Spec §6 `inventory_item.unit`. */
export const INVENTORY_UNITS = ['piece', 'set', 'sq_ft', 'running_ft'] as const;
export type InventoryUnit = (typeof INVENTORY_UNITS)[number];

export const inventoryContactSchema = z.object({
  id: z.string(),
  label: z.string(),
  phone: z.string(),
  whatsappNumber: z.string().nullable(),
});
export type InventoryContact = z.infer<typeof inventoryContactSchema>;

export const inventoryShellSchema = z.object({
  /** Active categories, in admin order, with how many items planners can see. */
  categories: z.array(z.object({ id: z.string(), name: z.string(), itemCount: z.number().int() })),
  /** In admin order: Enquire uses the first unless the planner picks another. */
  contacts: z.array(inventoryContactSchema),
  /** For the message's sign-off. */
  sender: z.object({ plannerName: z.string(), companyName: z.string() }),
});
export type InventoryShell = z.infer<typeof inventoryShellSchema>;
export type InventoryCategoryChip = InventoryShell['categories'][number];

export const inventoryItemSchema = z.object({
  id: z.string(),
  categoryId: z.string(),
  categoryName: z.string(),
  name: z.string(),
  description: z.string().nullable(),
  specs: z.string().nullable(),
  unit: z.enum(INVENTORY_UNITS),
  indicativeRate: z.number().int().nullable(),
  /** Signed links; the first is the cover. */
  photos: z.array(z.object({ url: z.string() })),
});
export type InventoryItem = z.infer<typeof inventoryItemSchema>;

export const inventoryPageSchema = z.object({
  data: z.array(inventoryItemSchema),
  nextCursor: z.string().nullable(),
});
