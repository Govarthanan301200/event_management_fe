import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import type { InventoryItem } from '../api/inventory.schema';
import type { useInventoryItems } from '../hooks/use-inventory';
import { ItemCard } from './item-card';
import { LoadFailed } from './catalogue-states';

type ItemGridProps = {
  query: ReturnType<typeof useInventoryItems>;
  /** What to show when nothing matches the chip or search. */
  empty: ReactNode;
  onEnquire: (item: InventoryItem) => void;
};

const GRID = 'grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4';

/** S15 item cards, 48 a page with Load more (decision 2026-11-29). */
export function ItemGrid({ query, empty, onEnquire }: ItemGridProps) {
  if (query.isPending && query.fetchStatus === 'paused') {
    return (
      <p role="status" className="py-8 text-body text-muted-foreground">
        You&apos;re offline. These items will load when you&apos;re back online.
      </p>
    );
  }
  if (query.isPending) return <ItemGridSkeleton />;
  if (query.isError && !query.data) {
    return <LoadFailed what="items" onRetry={() => void query.refetch()} />;
  }
  const items = query.data.pages.flatMap((page) => page.data);
  if (items.length === 0) return <>{empty}</>;

  return (
    <div className="flex flex-col gap-4">
      <ul
        aria-label="Items"
        aria-busy={query.isPlaceholderData ? true : undefined}
        className={cn(
          GRID,
          'transition-opacity duration-200',
          query.isPlaceholderData && 'opacity-60',
        )}
      >
        {items.map((item) => (
          <ItemCard key={item.id} item={item} onEnquire={onEnquire} />
        ))}
      </ul>
      {query.isFetchNextPageError ? (
        <div role="alert" className="flex flex-col items-center gap-2">
          <p className="text-body text-danger">⚠ Couldn&apos;t load more items.</p>
          {/* A stale cursor (an item was hidden meanwhile) needs the list read again. */}
          <Button variant="outline" onClick={() => void query.refetch()}>
            Try again
          </Button>
        </div>
      ) : null}
      {query.hasNextPage && !query.isFetchNextPageError ? (
        <Button
          variant="outline"
          className="self-center"
          disabled={query.isFetchingNextPage}
          onClick={() => void query.fetchNextPage()}
        >
          {query.isFetchingNextPage ? 'Loading…' : 'Load more'}
        </Button>
      ) : null}
    </div>
  );
}

export function ItemGridSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading items" className={GRID}>
      {['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'].map((key) => (
        <div key={key} className="flex flex-col gap-2 rounded-md border border-border bg-card p-0">
          <Skeleton className="aspect-4/3 w-full rounded-none" />
          <div className="flex flex-col gap-2 p-3">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-3 w-1/2" />
            <Skeleton className="h-9 w-full" />
          </div>
        </div>
      ))}
    </div>
  );
}
