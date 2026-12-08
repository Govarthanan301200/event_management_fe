import { useOnline } from '@/hooks/use-online';

/** Design system offline bar. The console needs a connection to change anything. */
export function OfflineBar() {
  const online = useOnline();
  if (online) return null;
  return (
    <p
      role="status"
      className="border-b border-border bg-muted px-4 py-2 text-label text-muted-foreground sm:px-8"
    >
      You&apos;re offline. Reconnect to make changes.
    </p>
  );
}
