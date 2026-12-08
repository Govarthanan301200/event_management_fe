import { z } from 'zod';

/** Spec §6 `inventory_item.unit`. */
export const INVENTORY_UNITS = ['piece', 'set', 'sq_ft', 'running_ft'] as const;
export type InventoryUnit = (typeof INVENTORY_UNITS)[number];

export const adminSchema = z.object({ id: z.string(), name: z.string(), email: z.string() });
export type Admin = z.infer<typeof adminSchema>;

export const categorySchema = z.object({
  id: z.string(),
  name: z.string(),
  sortOrder: z.number(),
  archivedAt: z.coerce.date().nullable(),
  itemCount: z.number(),
  shownCount: z.number(),
});
export type InventoryCategory = z.infer<typeof categorySchema>;

export const photoSchema = z.object({ fileId: z.string(), url: z.string() });
export type Photo = z.infer<typeof photoSchema>;

export const itemSchema = z.object({
  id: z.string(),
  categoryId: z.string(),
  categoryName: z.string(),
  name: z.string(),
  description: z.string().nullable(),
  specs: z.string().nullable(),
  unit: z.enum(INVENTORY_UNITS),
  indicativeRate: z.number().nullable(),
  visible: z.boolean(),
  /** What planners see: the item's toggle, unless its category is archived. */
  plannerVisibility: z.enum(['shown', 'hidden', 'category_archived']),
  sortOrder: z.number(),
  photos: z.array(photoSchema),
  updatedAt: z.coerce.date(),
});
export type InventoryItem = z.infer<typeof itemSchema>;

export const contactSchema = z.object({
  id: z.string(),
  label: z.string(),
  phone: z.string(),
  whatsappNumber: z.string().nullable(),
  sortOrder: z.number(),
});
export type AdminContact = z.infer<typeof contactSchema>;

export type ItemInput = {
  categoryId: string;
  name: string;
  description: string;
  specs: string;
  unit: InventoryUnit;
  indicativeRate: number | null;
  visible: boolean;
};
export type ContactInput = { label: string; phone: string; whatsappNumber: string };
