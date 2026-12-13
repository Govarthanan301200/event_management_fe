import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useCatalogue } from '../hooks/use-catalogue';
import { useSelectedCategory } from '../hooks/use-selected-category';
import { AddCategoryDialog } from './add-category-dialog';
import { CategoryGrid } from './category-grid';
import { CategoryView } from './category-view';

/**
 * S2 Settings › Service catalogue (spec §8), labelled Services. Icon tiles first; a tile opens
 * its category (Services redesign, user choice 2026-12-13).
 */
export function CataloguePage() {
  const query = useCatalogue();
  const categories = query.data?.categories ?? [];
  const { selected, open, switchTo, close } = useSelectedCategory(categories);

  if (query.isPending) return <CatalogueSkeleton />;
  if (query.isError) {
    return (
      <div role="alert" className="flex flex-col items-start gap-3 py-8">
        <p className="text-body text-danger">⚠ Couldn&apos;t load your catalogue.</p>
        <Button variant="outline" onClick={() => void query.refetch()}>
          Try again
        </Button>
      </div>
    );
  }
  if (categories.length === 0) {
    return (
      <div className="flex flex-col items-start gap-2 py-16">
        <h2 className="text-title-serif">Add your first category</h2>
        <p className="text-body text-muted-foreground">
          Categories group the services clients choose from, like Decor or Food and Beverage.
        </p>
        <AddCategoryDialog
          onCreated={open}
          trigger={
            <Button variant="outline">
              <Plus strokeWidth={1.75} aria-hidden="true" />
              Add category
            </Button>
          }
        />
      </div>
    );
  }
  if (!selected) return <CategoryGrid catalogue={query.data} onOpen={open} />;

  return (
    <CategoryView category={selected} categories={categories} onBack={close} onSwitch={switchTo} />
  );
}

function CatalogueSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading catalogue" className="flex flex-col gap-4">
      <Skeleton className="h-10 w-full sm:w-72" />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-[repeat(auto-fill,minmax(13.5rem,1fr))] sm:gap-4">
        {['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'].map((key) => (
          <Skeleton key={key} className="h-44 rounded-md" />
        ))}
      </div>
    </div>
  );
}
