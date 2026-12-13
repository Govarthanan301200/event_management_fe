import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import type { DirectoryFilter } from '../api/vendors.api';
import { useVendorList } from '../hooks/use-vendors';
import { VendorCard } from './vendor-card';

type VendorCardsProps = {
  filter: DirectoryFilter;
  /** The query string of the current view, carried to the profile for its Back link. */
  from: string;
  /** What to show when nothing matches the filter. */
  empty: ReactNode;
};

const GRID = 'grid gap-3 sm:grid-cols-[repeat(auto-fill,minmax(18rem,1fr))] sm:gap-4';

/** S3 vendors as cards (vendors redesign 2026-12-13), paged by name with Load more. */
export function VendorCards({ filter, from, empty }: VendorCardsProps) {
  const query = useVendorList(filter);

  if (query.isPending) return <VendorCardsSkeleton />;
  if (query.isError) {
    return (
      <div role="alert" className="flex flex-col items-start gap-3 py-8">
        <p className="text-body text-danger">⚠ Couldn&apos;t load vendors.</p>
        <Button variant="outline" onClick={() => void query.refetch()}>
          Try again
        </Button>
      </div>
    );
  }
  const vendors = query.data.pages.flatMap((page) => page.data);
  if (vendors.length === 0) return <>{empty}</>;

  return (
    <div className="flex flex-col gap-4">
      <ul
        aria-label="Vendors"
        aria-busy={query.isPlaceholderData ? true : undefined}
        className={cn(
          GRID,
          'transition-opacity duration-200',
          query.isPlaceholderData && 'opacity-60',
        )}
      >
        {vendors.map((vendor) => (
          <VendorCard key={vendor.id} vendor={vendor} categoryId={filter.categoryId} from={from} />
        ))}
      </ul>
      {query.hasNextPage ? (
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

function VendorCardsSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading vendors" className={GRID}>
      {['a', 'b', 'c', 'd', 'e', 'f'].map((key) => (
        <Skeleton key={key} className="h-44 w-full rounded-md" />
      ))}
    </div>
  );
}
