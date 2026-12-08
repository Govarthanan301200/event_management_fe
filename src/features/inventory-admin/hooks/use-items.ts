import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  adminKeys,
  createItem,
  deleteItem,
  itemOptions,
  itemsOptions,
  reorderItems,
  updateItem,
  type ItemFilter,
} from '../api/inventory-admin.api';
import type { InventoryItem, ItemInput } from '../api/inventory-admin.schema';
import { useOptimisticReorder } from './use-reorder';

export function useItems(filter: ItemFilter) {
  return useQuery(itemsOptions(filter));
}

export function useItem(id: string | null) {
  return useQuery({ ...itemOptions(id ?? ''), enabled: id !== null });
}

/** A saved item updates its detail at once; lists and category counts refetch. */
export function useItemSaved() {
  const queryClient = useQueryClient();
  return async (item: InventoryItem) => {
    queryClient.setQueryData(adminKeys.item(item.id), item);
    await queryClient.invalidateQueries({ queryKey: [...adminKeys.items(), 'list'] });
    await queryClient.invalidateQueries({ queryKey: adminKeys.categories() });
  };
}

export function useCreateItem() {
  const saved = useItemSaved();
  return useMutation({ mutationFn: createItem, onSuccess: saved });
}

export function useUpdateItem() {
  const saved = useItemSaved();
  return useMutation({
    mutationFn: ({ id, change }: { id: string; change: Partial<ItemInput> }) =>
      updateItem(id, change),
    onSuccess: saved,
  });
}

export function useDeleteItem() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteItem,
    onSuccess: async (_data, id) => {
      queryClient.removeQueries({ queryKey: adminKeys.item(id) });
      await queryClient.invalidateQueries({ queryKey: [...adminKeys.items(), 'list'] });
      await queryClient.invalidateQueries({ queryKey: adminKeys.categories() });
    },
  });
}

/** Only offered while the list shows one whole category (no search or visibility filter). */
export function useReorderItems(filter: ItemFilter) {
  const categoryId = filter.categoryId ?? '';
  return useOptimisticReorder(adminKeys.itemList(filter), (ids) => reorderItems(categoryId, ids));
}
