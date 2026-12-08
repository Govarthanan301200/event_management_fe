import { useState } from 'react';
import { SearchField } from '@/components/shared/search-field';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import type { InventoryShell } from '../api/inventory.schema';
import { useCatalogueFilter } from '../hooks/use-catalogue-filter';
import { useInventoryItems, useInventoryShell } from '../hooks/use-inventory';
import { totalItems } from '../lib/category-chips';
import { CatalogueEmpty, CatalogueOfflineBar, LoadFailed } from './catalogue-states';
import { CategoryChips } from './category-chips';
import { EnquireSheet } from './enquire-sheet';
import { ItemGrid, ItemGridSkeleton } from './item-grid';

/**
 * S15 planner catalogue (spec §16): the central team's rental items, read-only. Browse by
 * category chip or search, then Enquire by phone or WhatsApp. Nothing is stored (spec §16 step 4).
 */
export function InventoryPage() {
  const shell = useInventoryShell();

  // A first visit while offline: the read waits for the network (S15 isn't cached offline).
  if (shell.isPending && shell.fetchStatus === 'paused') {
    return (
      <div className="flex flex-col gap-6">
        <h1 className="text-headline">Inventory</h1>
        <CatalogueEmpty title="You're offline">
          The inventory needs a connection to load. It will appear when you&apos;re back online.
        </CatalogueEmpty>
      </div>
    );
  }
  if (shell.isPending) return <InventorySkeleton />;
  if (shell.isError) {
    return (
      <div className="flex flex-col gap-6">
        <h1 className="text-headline">Inventory</h1>
        <LoadFailed what="inventory" onRetry={() => void shell.refetch()} />
      </div>
    );
  }
  return <Catalogue shell={shell.data} />;
}

type CatalogueProps = { shell: InventoryShell };

function Catalogue({ shell }: CatalogueProps) {
  const catalogue = useCatalogueFilter();
  const items = useInventoryItems(catalogue.filter);
  const [enquireId, setEnquireId] = useState<string | null>(null);
  // Looked up in the loaded pages, not copied: the panel closes if the item leaves the list.
  const enquireItem = items.data?.pages
    .flatMap((page) => page.data)
    .find((item) => item.id === enquireId);

  const filtered = catalogue.filter.q !== undefined || catalogue.categoryId !== undefined;
  if (totalItems(shell.categories) === 0 && !filtered) {
    return (
      <div className="flex flex-col gap-6">
        <h1 className="text-headline">Inventory</h1>
        <CatalogueEmpty title="Nothing in the inventory yet">
          The inventory team adds rental items here: stages, chandeliers, sheds, furniture and more.
          Check back soon.
        </CatalogueEmpty>
      </div>
    );
  }

  const category = shell.categories.find((entry) => entry.id === catalogue.categoryId);
  // "All" with nothing to show: items were hidden since the chips loaded.
  const allGone = (
    <CatalogueEmpty title="Nothing to show right now">
      The inventory team may be updating the catalogue. Check back soon.
    </CatalogueEmpty>
  );
  const empty = !filtered ? (
    allGone
  ) : catalogue.filter.q ? (
    <CatalogueEmpty
      title={`No items match “${catalogue.filter.q}”`}
      action={
        <Button
          variant="outline"
          className="mt-2"
          onClick={() => {
            catalogue.setSearch('');
          }}
        >
          Clear search
        </Button>
      }
    >
      Try another word, or search all categories.
    </CatalogueEmpty>
  ) : (
    <CatalogueEmpty
      title={`Nothing in ${category?.name ?? 'this category'} right now`}
      action={
        <Button
          variant="outline"
          className="mt-2"
          onClick={() => {
            catalogue.selectCategory(null);
          }}
        >
          Show all items
        </Button>
      }
    >
      The inventory team may add some later.
    </CatalogueEmpty>
  );

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-headline">Inventory</h1>
          <p className="text-body text-muted-foreground">
            Rental items from the central inventory team. Rates are a guide.
          </p>
        </div>
        <SearchField
          id="inventory-search"
          label="Search items"
          placeholder="Search items…"
          value={catalogue.q}
          onSearch={catalogue.setSearch}
        />
      </header>
      <CatalogueOfflineBar />
      <CategoryChips
        categories={shell.categories}
        selectedId={catalogue.categoryId}
        onSelect={catalogue.selectCategory}
      />
      <ItemGrid
        query={items}
        empty={empty}
        onEnquire={(item) => {
          setEnquireId(item.id);
        }}
      />
      {enquireItem ? (
        <EnquireSheet
          key={enquireItem.id}
          item={enquireItem}
          shell={shell}
          onClose={() => {
            setEnquireId(null);
          }}
        />
      ) : null}
    </div>
  );
}

function InventorySkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading the inventory" className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Skeleton className="h-9 w-40" />
        <Skeleton className="h-10 w-full sm:w-80" />
      </div>
      <div className="flex flex-wrap gap-2">
        {['a', 'b', 'c', 'd', 'e'].map((key) => (
          <Skeleton key={key} className="h-10 w-28 rounded-full lg:h-8" />
        ))}
      </div>
      <ItemGridSkeleton />
    </div>
  );
}
