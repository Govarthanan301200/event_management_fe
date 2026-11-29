import { onlineManager } from '@tanstack/react-query';
import { useSyncExternalStore } from 'react';

/** Online or not: TanStack's onlineManager, fed by the browser's online and offline events. */
export function useOnline(): boolean {
  return useSyncExternalStore(
    (onChange) => onlineManager.subscribe(onChange),
    () => onlineManager.isOnline(),
  );
}
