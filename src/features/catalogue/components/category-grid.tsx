import { ChevronRight, Plus } from 'lucide-react';
import { useState } from 'react';
import { SearchField } from '@/components/shared/search-field';
import { SortableList } from '@/components/shared/sortable-list';
import { Button } from '@/components/ui/button';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { moveTo, withArchivedLast } from '@/lib/order';
import type { Catalogue } from '../api/catalogue.schema';
import { useReorderCategories } from '../hooks/use-catalogue';
import { searchCategories } from '../lib/category-search';
import { AddCategoryDialog } from './add-category-dialog';
import { CategoryTile, SortableCategoryTile } from './category-tile';
import { ResetCatalogueMenu } from './reset-catalogue-menu';

const GRID = 'grid grid-cols-2 gap-3 sm:grid-cols-[repeat(auto-fill,minmax(13.5rem,1fr))] sm:gap-4';

type CategoryGridProps = {
  catalogue: Catalogue;
  onOpen: (categoryId: string) => void;
};

/**
 * S2 overview (Services redesign, user choice 2026-12-13): every category as an icon tile.
 * Drag a tile to set the order clients see; search finds a category by any service in it.
 * While searching, dragging is off, because the grid shows only some of the categories.
 */
export function CategoryGrid({ catalogue, onOpen }: CategoryGridProps) {
  const [query, setQuery] = useState('');
  const reorder = useReorderCategories();
  const active = catalogue.categories.filter((category) => !category.archivedAt);
  const archived = catalogue.categories.filter((category) => category.archivedAt);
  const ids = active.map((category) => category.id);
  const searching = query.trim() !== '';
  const results = searchCategories(active, query);
  const serviceTotal = active
    .flatMap((category) => category.services)
    .filter((service) => !service.archivedAt).length;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SearchField
          id="catalogue-search"
          label="Search services"
          placeholder="Search services, e.g. drone"
          value={query}
          onSearch={setQuery}
        />
        <div className="ml-auto flex items-center gap-2">
          <ResetCatalogueMenu canReset={catalogue.canReset} />
          <AddCategoryDialog
            onCreated={onOpen}
            trigger={
              <Button>
                <Plus strokeWidth={1.75} aria-hidden="true" />
                Add category
              </Button>
            }
          />
        </div>
      </div>

      {searching ? (
        <SearchResults results={results} onOpen={onOpen} />
      ) : (
        <>
          <p className="text-body text-muted-foreground">
            {active.length === 1 ? '1 category' : `${active.length} categories`} · {serviceTotal}{' '}
            {serviceTotal === 1 ? 'service' : 'services'}. Drag a tile to change the order clients
            see.
          </p>
          <SortableList
            ids={ids}
            layout="grid"
            nameOf={(id) => active.find((category) => category.id === id)?.name ?? 'category'}
            onMove={(id, overId) => {
              reorder.mutate(withArchivedLast(moveTo(ids, id, overId), catalogue.categories));
            }}
          >
            <ul aria-label="Categories" className={GRID}>
              {active.map((category) => (
                <SortableCategoryTile key={category.id} category={category} onOpen={onOpen} />
              ))}
              <li>
                <AddCategoryDialog
                  onCreated={onOpen}
                  trigger={
                    <button
                      type="button"
                      className="flex h-full min-h-44 w-full flex-col items-center justify-center gap-2 rounded-md border-[1.5px] border-dashed border-input text-label text-muted-foreground transition-colors duration-120 hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                    >
                      <Plus className="size-6" strokeWidth={1.5} aria-hidden="true" />
                      New category
                    </button>
                  }
                />
              </li>
            </ul>
          </SortableList>
          {archived.length > 0 ? (
            <Collapsible className="flex flex-col gap-3">
              <CollapsibleTrigger className="group flex w-fit items-center gap-1 rounded-sm text-label text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
                <ChevronRight
                  className="size-4 transition-transform duration-200 group-data-[state=open]:rotate-90"
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
                Archived categories ({archived.length})
              </CollapsibleTrigger>
              <CollapsibleContent>
                <ul aria-label="Archived categories" className={GRID}>
                  {archived.map((category) => (
                    <CategoryTile key={category.id} category={category} onOpen={onOpen} />
                  ))}
                </ul>
              </CollapsibleContent>
            </Collapsible>
          ) : null}
        </>
      )}
    </div>
  );
}

type SearchResultsProps = {
  results: ReturnType<typeof searchCategories>;
  onOpen: (categoryId: string) => void;
};

function SearchResults({ results, onOpen }: SearchResultsProps) {
  if (results.length === 0) {
    return (
      <p role="status" className="py-8 text-body text-muted-foreground">
        No category or service matches that. Check the spelling, or add it as a new service.
      </p>
    );
  }
  return (
    <ul aria-label="Matching categories" className={GRID}>
      {results.map(({ category, services }) => (
        <CategoryTile key={category.id} category={category} matches={services} onOpen={onOpen} />
      ))}
    </ul>
  );
}
