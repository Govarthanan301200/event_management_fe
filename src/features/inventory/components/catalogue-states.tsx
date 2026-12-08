import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { useOnline } from '@/hooks/use-online';

type LoadFailedProps = { what: string; onRetry: () => void };

/** A load error; offline, it says the page needs a connection (S15 isn't cached offline). */
export function LoadFailed({ what, onRetry }: LoadFailedProps) {
  const online = useOnline();
  return (
    <div role="alert" className="flex flex-col items-start gap-3 py-8">
      <p className="text-body text-danger">
        {online
          ? `⚠ Couldn't load the ${what}.`
          : "⚠ You're offline. The inventory needs a connection to load."}
      </p>
      <Button variant="outline" onClick={onRetry}>
        Try again
      </Button>
    </div>
  );
}

type CatalogueEmptyProps = { title: string; children: ReactNode; action?: ReactNode };

/** A `title-serif` line, one sentence of help, one action (design system empty state). */
export function CatalogueEmpty({ title, children, action }: CatalogueEmptyProps) {
  return (
    <div className="flex flex-col items-start gap-2 rounded-md border border-border bg-card px-4 py-8">
      <h2 className="text-title-serif">{title}</h2>
      <p className="max-w-prose text-body text-muted-foreground">{children}</p>
      {action}
    </div>
  );
}

/** Offline with the page already loaded: browsing what is here and calling still work. */
export function CatalogueOfflineBar() {
  const online = useOnline();
  if (online) return null;
  return (
    <p role="status" className="rounded-sm bg-muted px-3 py-2 text-label text-muted-foreground">
      Offline · showing the items already loaded. Call still works.
    </p>
  );
}
