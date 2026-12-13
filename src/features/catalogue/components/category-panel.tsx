import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { errorMessage } from '@/lib/api-client';
import type { CatalogueCategory } from '../api/catalogue.schema';
import { useReorderCategories, useUpdateCategory } from '../hooks/use-catalogue';
import { archiveWithUndo } from '@/lib/archive-with-undo';
import { moveBy, withArchivedLast } from '@/lib/order';
import type { ServiceDialogMode } from '../lib/service-form';
import { categoryIcon } from '../lib/category-icons';
import { serviceCountLabel } from '../lib/category-search';
import { CategoryIconBadge } from './category-icon-badge';
import { CategorySettings } from './category-settings';
import { EditCategoryDialog } from './edit-category-dialog';
import { RowMenu } from '@/components/shared/row-menu';
import { ServiceDialog } from './service-dialog';
import { ServiceTable } from './service-table';

type CategoryPanelProps = {
  category: CatalogueCategory;
  /** Every category, in order (for Move earlier / later and "move service to"). */
  categories: CatalogueCategory[];
};

/** S2 opened category: its icon, rules and services. "Add service" is the view's primary action. */
export function CategoryPanel({ category, categories }: CategoryPanelProps) {
  const [serviceDialog, setServiceDialog] = useState<ServiceDialogMode | null>(null);
  const [editing, setEditing] = useState(false);
  const update = useUpdateCategory();
  const reorder = useReorderCategories();
  const active = categories.filter((item) => !item.archivedAt);
  const activeIds = active.map((item) => item.id);
  const index = activeIds.indexOf(category.id);
  const archived = category.archivedAt !== null;

  const move = (delta: -1 | 1) => {
    reorder.mutate(withArchivedLast(moveBy(activeIds, category.id, delta), categories));
  };
  const restore = () => {
    update.mutate(
      { id: category.id, change: { archived: false } },
      { onError: (error) => toast.error(errorMessage(error, "Couldn't restore. Try again.")) },
    );
  };

  return (
    <section aria-labelledby="category-heading" className="flex min-w-0 flex-col gap-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-4">
          <button
            type="button"
            aria-label={`Change icon for ${category.name} (now ${categoryIcon(category.icon).label})`}
            title="Change icon"
            onClick={() => {
              setEditing(true);
            }}
            className="shrink-0 rounded-md transition-opacity duration-120 hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <CategoryIconBadge icon={category.icon} size="lg" />
          </button>
          <div className="flex min-w-0 flex-col gap-0.5">
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              <h2 id="category-heading" className="text-title-serif break-words">
                {category.name}
              </h2>
              {archived ? (
                <span className="rounded-sm bg-muted px-2 py-0.5 text-caption font-medium text-muted-foreground">
                  Archived
                </span>
              ) : null}
            </div>
            <p className="text-label text-muted-foreground">{serviceCountLabel(category)}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <RowMenu
            label={`Actions for ${category.name}`}
            items={[
              {
                label: 'Edit name and icon',
                onSelect: () => {
                  setEditing(true);
                },
              },
              ...(archived
                ? []
                : [
                    {
                      label: 'Move earlier',
                      disabled: index <= 0,
                      onSelect: () => {
                        move(-1);
                      },
                    },
                    {
                      label: 'Move later',
                      disabled: index === active.length - 1,
                      onSelect: () => {
                        move(1);
                      },
                    },
                    {
                      label: 'Archive category',
                      tone: 'danger' as const,
                      onSelect: () => {
                        archiveWithUndo(update.mutate, category);
                      },
                    },
                  ]),
            ]}
          />
          {archived ? (
            <Button onClick={restore} disabled={update.isPending}>
              Restore category
            </Button>
          ) : (
            <Button
              onClick={() => {
                setServiceDialog({ kind: 'add', category });
              }}
            >
              Add service
            </Button>
          )}
        </div>
      </header>

      {archived ? (
        <p className="text-body text-muted-foreground">
          This category is archived. Its services are hidden from the client form and from new
          plans.
        </p>
      ) : null}

      <CategorySettings category={category} />
      <ServiceTable
        category={category}
        onAdd={() => {
          setServiceDialog({ kind: 'add', category });
        }}
        onEdit={(service) => {
          setServiceDialog({ kind: 'edit', service, category });
        }}
      />

      <ServiceDialog
        mode={serviceDialog}
        categories={active}
        onClose={() => {
          setServiceDialog(null);
        }}
      />
      <EditCategoryDialog category={category} open={editing} onOpenChange={setEditing} />
    </section>
  );
}
