import { useMutation, useQueryClient, type QueryKey } from '@tanstack/react-query';
import { toast } from 'sonner';
import { errorMessage } from '@/lib/api-client';
import { sortByIds } from '@/lib/order';

/**
 * Optimistic reorder with rollback, like the catalogue lists: the list moves at once, the server
 * gets the full order, and a failure puts the old order back with a toast.
 */
export function useOptimisticReorder(
  key: QueryKey,
  save: (ids: string[]) => Promise<unknown>,
  refresh: QueryKey[] = [],
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: save,
    onMutate: async (ids: string[]) => {
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<{ id: string }[]>(key);
      if (previous) queryClient.setQueryData(key, sortByIds(previous, ids));
      return { previous };
    },
    onError: (error, _ids, context) => {
      if (context?.previous) queryClient.setQueryData(key, context.previous);
      toast.error(errorMessage(error, "Couldn't save the new order. Try again."));
    },
    onSettled: async () => {
      await queryClient.invalidateQueries({ queryKey: key });
      for (const other of refresh) await queryClient.invalidateQueries({ queryKey: other });
    },
  });
}
