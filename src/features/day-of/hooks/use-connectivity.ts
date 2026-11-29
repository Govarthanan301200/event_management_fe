import { useMutationState } from '@tanstack/react-query';
import { tasksKeys } from '@/features/tasks';
import { useOnline } from '@/hooks/use-online';

/**
 * Online or not (TanStack's onlineManager, fed by the browser), and how many status changes are
 * waiting to sync (paused mutations, persisted to IndexedDB). Spec §14 offline.
 */
export function useConnectivity() {
  const online = useOnline();
  const waiting = useMutationState({
    filters: { mutationKey: tasksKeys.status(), predicate: (mutation) => mutation.state.isPaused },
    select: (mutation) => mutation.mutationId,
  }).length;
  return { online, waiting };
}
