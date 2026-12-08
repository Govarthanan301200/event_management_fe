import { infiniteQueryOptions, queryOptions } from '@tanstack/react-query';
import { getAccessToken } from '@/features/auth/api/supabase';
import { apiRequest, dataOf } from '@/lib/api-client';
import { inventoryPageSchema, inventoryShellSchema } from './inventory.schema';

export type CatalogueFilter = { categoryId?: string; q?: string };

export const inventoryKeys = {
  all: ['inventory'] as const,
  shell: () => [...inventoryKeys.all, 'shell'] as const,
  items: (filter: CatalogueFilter) => [...inventoryKeys.all, 'items', filter] as const,
};

/** S15's chips, the admin contacts and the sender: `GET /api/v1/inventory`. */
export function inventoryShellOptions() {
  return queryOptions({
    queryKey: inventoryKeys.shell(),
    queryFn: async () =>
      apiRequest('/api/v1/inventory', dataOf(inventoryShellSchema), {
        token: await getAccessToken(),
      }),
  });
}

/** Visible items, 48 a page (spec §16; the server filters and searches, ignoring case). */
export function inventoryItemsOptions(filter: CatalogueFilter) {
  return infiniteQueryOptions({
    queryKey: inventoryKeys.items(filter),
    initialPageParam: undefined as string | undefined,
    queryFn: async ({ pageParam }) => {
      const params = new URLSearchParams();
      if (filter.categoryId) params.set('categoryId', filter.categoryId);
      if (filter.q) params.set('q', filter.q);
      if (pageParam) params.set('cursor', pageParam);
      const query = params.toString();
      return apiRequest(`/api/v1/inventory/items${query ? `?${query}` : ''}`, inventoryPageSchema, {
        token: await getAccessToken(),
      });
    },
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
  });
}
