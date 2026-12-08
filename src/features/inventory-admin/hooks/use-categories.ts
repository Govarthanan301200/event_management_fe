import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  adminKeys,
  categoriesOptions,
  createCategory,
  deleteCategory,
  reorderCategories,
  updateCategory,
} from '../api/inventory-admin.api';
import { useOptimisticReorder } from './use-reorder';

export function useCategories() {
  return useQuery(categoriesOptions());
}

/** Categories carry item counts, and archiving one changes what items show to planners. */
function useRefresh() {
  const queryClient = useQueryClient();
  return async () => {
    await queryClient.invalidateQueries({ queryKey: adminKeys.categories() });
    await queryClient.invalidateQueries({ queryKey: adminKeys.items() });
  };
}

export function useCreateCategory() {
  const refresh = useRefresh();
  return useMutation({ mutationFn: createCategory, onSuccess: refresh });
}

export function useUpdateCategory() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: ({ id, change }: { id: string; change: { name?: string; archived?: boolean } }) =>
      updateCategory(id, change),
    onSuccess: refresh,
  });
}

export function useDeleteCategory() {
  const refresh = useRefresh();
  return useMutation({ mutationFn: deleteCategory, onSuccess: refresh });
}

export function useReorderCategories() {
  return useOptimisticReorder(adminKeys.categories(), reorderCategories);
}
