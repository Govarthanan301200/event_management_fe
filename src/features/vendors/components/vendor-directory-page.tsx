import { useQuery } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { Link } from 'react-router';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { catalogueOptions } from '@/features/catalogue';
import { useDirectoryFilter } from '../hooks/use-directory-filter';
import { useVendorFacets } from '../hooks/use-vendors';
import { categoryTiles, serviceChips } from '../lib/directory';
import { DirectoryEmpty } from './directory-empty';
import { ServiceFilterChips } from './service-filter-chips';
import { VendorCards } from './vendor-cards';
import { VendorCategoryGrid } from './vendor-category-grid';
import { VendorListView } from './vendor-list-view';
import { VendorSearch } from './vendor-search';

/**
 * S3 Vendor directory (spec §9; vendors redesign, user choice 2026-12-13): category tiles that
 * open a list of vendor cards, like the Services page. Searching from the tiles looks through
 * every active vendor; searching in a list looks within it.
 */
export function VendorDirectoryPage() {
  const catalogue = useQuery(catalogueOptions());
  const facets = useVendorFacets();
  const directory = useDirectoryFilter();

  if (catalogue.isPending || facets.isPending) return <DirectorySkeleton />;
  if (catalogue.isError || facets.isError) {
    return (
      <div role="alert" className="flex flex-col items-start gap-3 py-8">
        <p className="text-body text-danger">⚠ Couldn&apos;t load vendors.</p>
        <Button
          variant="outline"
          onClick={() => {
            void catalogue.refetch();
            void facets.refetch();
          }}
        >
          Try again
        </Button>
      </div>
    );
  }

  if (facets.data.total === 0 && facets.data.archived === 0) return <FirstVendor />;

  const { scope, filter } = directory;
  const tiles = categoryTiles(catalogue.data, facets.data);
  const category =
    scope.kind === 'category' ? tiles.find((tile) => tile.id === scope.categoryId) : undefined;
  const chips = category
    ? serviceChips(catalogue.data, facets.data, category.id, directory.serviceId)
    : [];
  const service = chips.find((chip) => chip.id === directory.serviceId);
  const empty = (
    <DirectoryEmpty
      search={filter.q}
      serviceName={service?.name}
      serviceId={service?.id}
      categoryName={category?.name}
      archived={scope.kind === 'archived'}
      onClearSearch={() => {
        directory.setSearch('');
      }}
    />
  );
  const cards = <VendorCards filter={filter} from={directory.search} empty={empty} />;

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-headline">Vendors</h1>
        <div className="flex w-full flex-wrap items-center gap-3 sm:w-auto sm:flex-nowrap">
          <div className="w-full sm:w-72">
            <VendorSearch value={directory.q} onSearch={directory.setSearch} />
          </div>
          <Button asChild className="ml-auto h-10 px-4">
            <Link to="/vendors/new">
              <Plus strokeWidth={1.5} aria-hidden="true" />
              Add vendor
            </Link>
          </Button>
        </div>
      </header>
      {scope.kind === 'grid' ? (
        filter.q ? (
          <section aria-labelledby="search-title" className="flex flex-col gap-4">
            <h2 id="search-title" className="text-heading">
              Vendors matching “{filter.q}”
            </h2>
            {cards}
          </section>
        ) : (
          <VendorCategoryGrid
            tiles={tiles}
            total={facets.data.total}
            archived={facets.data.archived}
            onOpen={directory.open}
          />
        )
      ) : (
        <VendorListView
          scope={scope}
          tiles={tiles}
          total={facets.data.total}
          archived={facets.data.archived}
          onBack={directory.close}
          onSwitch={directory.switchTo}
          filters={
            category ? (
              <ServiceFilterChips
                total={category.count}
                chips={chips}
                selectedId={directory.serviceId}
                onSelect={directory.selectService}
              />
            ) : null
          }
        >
          {cards}
        </VendorListView>
      )}
    </div>
  );
}

function FirstVendor() {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-headline">Vendors</h1>
      <div className="flex flex-col items-start gap-2 py-12">
        <h2 className="text-title-serif">Add your first vendor</h2>
        <p className="max-w-prose text-body text-muted-foreground">
          Keep the caterers, decorators and photographers you book, linked to the exact services
          they offer. You&apos;ll pick from them when you plan an event.
        </p>
        <Button asChild className="mt-2 h-10 px-4">
          <Link to="/vendors/new">
            <Plus strokeWidth={1.5} aria-hidden="true" />
            Add vendor
          </Link>
        </Button>
      </div>
    </div>
  );
}

function DirectorySkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading vendors" className="flex flex-col gap-6">
      <Skeleton className="h-9 w-40" />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-[repeat(auto-fill,minmax(13.5rem,1fr))] sm:gap-4">
        {['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'].map((key) => (
          <Skeleton key={key} className="h-40 w-full rounded-md sm:h-44" />
        ))}
      </div>
    </div>
  );
}
