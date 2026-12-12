import { queryOptions } from '@tanstack/react-query';
import { z } from 'zod';
import { apiRequest, dataOf } from '@/lib/api-client';
import { putToStorage, uploadedFileSchema, uploadSchema } from '@/lib/direct-upload';
import { getAdminAccessToken } from './admin-auth';
import {
  adminSchema,
  categorySchema,
  contactSchema,
  itemSchema,
  type ContactInput,
  type ItemInput,
} from './inventory-admin.schema';

const BASE = '/api/v1/admin';

export const adminKeys = {
  all: ['admin'] as const,
  me: () => [...adminKeys.all, 'me'] as const,
  categories: () => [...adminKeys.all, 'categories'] as const,
  items: () => [...adminKeys.all, 'items'] as const,
  itemList: (filter: ItemFilter) => [...adminKeys.items(), 'list', filter] as const,
  item: (id: string) => [...adminKeys.items(), 'detail', id] as const,
  contacts: () => [...adminKeys.all, 'contacts'] as const,
};

export type ItemFilter = {
  categoryId: string | null;
  q: string;
  visibility: 'shown' | 'hidden' | null;
};

type Method = 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';

async function call<T extends z.ZodType>(
  path: string,
  schema: T,
  method: Method = 'GET',
  body?: unknown,
) {
  return apiRequest(`${BASE}${path}`, schema, {
    method,
    token: await getAdminAccessToken(),
    ...(body === undefined ? {} : { body }),
  });
}

export function adminMeOptions() {
  return queryOptions({
    queryKey: adminKeys.me(),
    queryFn: () => call('/me', dataOf(adminSchema)),
    // A 403 means "not an admin": asking again won't change it.
    retry: false,
  });
}

// Categories
export function categoriesOptions() {
  return queryOptions({
    queryKey: adminKeys.categories(),
    queryFn: () => call('/inventory/categories', dataOf(z.array(categorySchema))),
  });
}
export const createCategory = (name: string) =>
  call('/inventory/categories', dataOf(categorySchema), 'POST', { name });
export const updateCategory = (id: string, change: { name?: string; archived?: boolean }) =>
  call(`/inventory/categories/${id}`, dataOf(categorySchema), 'PATCH', change);
export const deleteCategory = (id: string) =>
  call(`/inventory/categories/${id}`, z.undefined(), 'DELETE');
export const reorderCategories = (ids: string[]) =>
  call('/inventory/categories/order', z.undefined(), 'PUT', { ids });

// Items
export function itemsOptions(filter: ItemFilter) {
  const params = new URLSearchParams();
  if (filter.categoryId) params.set('categoryId', filter.categoryId);
  if (filter.q) params.set('q', filter.q);
  if (filter.visibility) params.set('visibility', filter.visibility);
  const query = params.toString();
  return queryOptions({
    queryKey: adminKeys.itemList(filter),
    queryFn: () => call(`/inventory/items${query ? `?${query}` : ''}`, dataOf(z.array(itemSchema))),
  });
}
export function itemOptions(id: string) {
  return queryOptions({
    queryKey: adminKeys.item(id),
    queryFn: () => call(`/inventory/items/${id}`, dataOf(itemSchema)),
  });
}

/** Empty text means "none" (stored as null), as the server does. */
const itemBody = (input: Partial<ItemInput>) => ({
  ...input,
  ...(input.description === undefined ? {} : { description: input.description.trim() || null }),
  ...(input.specs === undefined ? {} : { specs: input.specs.trim() || null }),
});
export const createItem = (input: ItemInput) =>
  call('/inventory/items', dataOf(itemSchema), 'POST', itemBody(input));
export const updateItem = (id: string, change: Partial<ItemInput>) =>
  call(`/inventory/items/${id}`, dataOf(itemSchema), 'PATCH', itemBody(change));
export const deleteItem = (id: string) => call(`/inventory/items/${id}`, z.undefined(), 'DELETE');
export const reorderItems = (categoryId: string, ids: string[]) =>
  call(`/inventory/categories/${categoryId}/items/order`, z.undefined(), 'PUT', { ids });

// Photos: presigned PUT → straight to storage → the server checks it → attach.
/**
 * Steps 1–2: a presigned PUT, the upload, and the server's check. Returns the checked file's id.
 * Safe to run for several photos at once; attaching (step 3) is done one at a time, in order.
 */
export async function preparePhoto(itemId: string, photo: Blob): Promise<string> {
  const upload = await call(
    `/inventory/items/${itemId}/photos/uploads`,
    dataOf(uploadSchema),
    'POST',
    {
      contentType: photo.type,
      sizeBytes: photo.size,
    },
  );
  await putToStorage(upload, photo, "The photo didn't upload. Try again.");
  const checked = await call(
    `/files/${upload.fileId}/complete`,
    dataOf(uploadedFileSchema),
    'POST',
  );
  return checked.id;
}
/** Also Undo of a removal: the file is kept for 7 days. */
export const attachPhoto = (itemId: string, fileId: string) =>
  call(`/inventory/items/${itemId}/photos`, dataOf(itemSchema), 'POST', { fileId });
export const removePhoto = (itemId: string, fileId: string) =>
  call(`/inventory/items/${itemId}/photos/${fileId}`, dataOf(itemSchema), 'DELETE');
export const reorderPhotos = (itemId: string, fileIds: string[]) =>
  call(`/inventory/items/${itemId}/photos/order`, dataOf(itemSchema), 'PUT', { fileIds });

// Admin contacts
export function contactsOptions() {
  return queryOptions({
    queryKey: adminKeys.contacts(),
    queryFn: () => call('/contacts', dataOf(z.array(contactSchema))),
  });
}
const contactBody = (input: Partial<ContactInput>) => ({
  ...input,
  ...(input.whatsappNumber === undefined ? {} : { whatsappNumber: input.whatsappNumber.trim() }),
});
export const createContact = (input: ContactInput) =>
  call('/contacts', dataOf(contactSchema), 'POST', contactBody(input));
export const updateContact = (id: string, change: Partial<ContactInput>) =>
  call(`/contacts/${id}`, dataOf(contactSchema), 'PATCH', contactBody(change));
export const deleteContact = (id: string) => call(`/contacts/${id}`, z.undefined(), 'DELETE');
export const reorderContacts = (ids: string[]) =>
  call('/contacts/order', z.undefined(), 'PUT', { ids });
