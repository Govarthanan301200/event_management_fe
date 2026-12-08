import { useState } from 'react';
import { toast } from 'sonner';
import { ArchivedSection } from '@/components/shared/archived-section';
import { NameDialog } from '@/components/shared/name-dialog';
import { SortableList } from '@/components/shared/sortable-list';
import { Button } from '@/components/ui/button';
import { useOnline } from '@/hooks/use-online';
import { errorMessage } from '@/lib/api-client';
import { moveBy, moveTo, withArchivedLast } from '@/lib/order';
import type { InventoryCategory } from '../api/inventory-admin.schema';
import {
  useCategories,
  useCreateCategory,
  useDeleteCategory,
  useReorderCategories,
  useUpdateCategory,
} from '../hooks/use-categories';
import { CategoryRow } from './category-row';
import { ConfirmDeleteDialog } from './confirm-delete-dialog';
import { EmptyState, ListSkeleton, LoadError } from './list-states';

type DialogState =
  | { kind: 'add' }
  | { kind: 'rename'; category: InventoryCategory }
  | { kind: 'delete'; category: InventoryCategory }
  | null;

/** S16 Categories (spec §16): the chips planners filter by, in this order. */
export function CategoriesPage() {
  const query = useCategories();
  const create = useCreateCategory();
  const update = useUpdateCategory();
  const remove = useDeleteCategory();
  const reorder = useReorderCategories();
  const online = useOnline();
  const [dialog, setDialog] = useState<DialogState>(null);

  const heading = (
    <header className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex flex-col gap-1">
        <h1 id="categories-heading" className="text-heading">
          Categories
        </h1>
        <p className="text-body text-muted-foreground">
          The chips planners filter by, in this order.
        </p>
      </div>
      <Button
        disabled={!online}
        onClick={() => {
          setDialog({ kind: 'add' });
        }}
      >
        Add category
      </Button>
    </header>
  );

  if (query.isPending) {
    return (
      <section className="flex max-w-2xl flex-col gap-6">
        {heading}
        <ListSkeleton label="Loading categories" />
      </section>
    );
  }
  if (query.isError) {
    return (
      <section className="flex max-w-2xl flex-col gap-6">
        {heading}
        <LoadError message="Couldn't load the categories." onRetry={() => void query.refetch()} />
      </section>
    );
  }

  const categories = query.data;
  const active = categories.filter((category) => !category.archivedAt);
  const archived = categories.filter((category) => category.archivedAt);
  const ids = active.map((category) => category.id);
  const save = (next: string[]) => {
    reorder.mutate(withArchivedLast(next, categories));
  };
  const archive = (category: InventoryCategory) => {
    update.mutate(
      { id: category.id, change: { archived: true } },
      {
        onSuccess: () => {
          const hidden =
            category.itemCount > 0
              ? ` Its ${String(category.itemCount)} ${category.itemCount === 1 ? 'item is' : 'items are'} hidden from planners.`
              : '';
          toast(`Archived ${category.name}.${hidden}`, {
            duration: 5000,
            action: {
              label: 'Undo',
              onClick: () => {
                update.mutate({ id: category.id, change: { archived: false } });
              },
            },
          });
        },
        onError: (error) => {
          toast.error(errorMessage(error, `Couldn't archive ${category.name}. Try again.`));
        },
      },
    );
  };

  return (
    <section aria-labelledby="categories-heading" className="flex max-w-2xl flex-col gap-6">
      {heading}
      {active.length === 0 ? (
        <EmptyState title="Add your first category">
          For example Chandeliers and Hanging Decor, or Generators.
        </EmptyState>
      ) : (
        <SortableList
          ids={ids}
          nameOf={(id) => active.find((category) => category.id === id)?.name ?? 'category'}
          onMove={(id, overId) => {
            save(moveTo(ids, id, overId));
          }}
        >
          <ul
            aria-label="Categories"
            className="divide-y divide-border rounded-md border border-border bg-card"
          >
            {active.map((category, index) => (
              <CategoryRow
                key={category.id}
                category={category}
                disabled={!online}
                actions={[
                  {
                    label: 'Rename',
                    disabled: !online,
                    onSelect: () => {
                      setDialog({ kind: 'rename', category });
                    },
                  },
                  {
                    label: 'Move up',
                    disabled: !online || index === 0,
                    onSelect: () => {
                      save(moveBy(ids, category.id, -1));
                    },
                  },
                  {
                    label: 'Move down',
                    disabled: !online || index === active.length - 1,
                    onSelect: () => {
                      save(moveBy(ids, category.id, 1));
                    },
                  },
                  {
                    label: 'Archive',
                    tone: 'danger',
                    disabled: !online,
                    onSelect: () => {
                      archive(category);
                    },
                  },
                  {
                    label: 'Delete',
                    tone: 'danger',
                    disabled: !online || category.itemCount > 0,
                    hint:
                      category.itemCount > 0 ? 'Only an empty category can be deleted' : undefined,
                    onSelect: () => {
                      setDialog({ kind: 'delete', category });
                    },
                  },
                ]}
              />
            ))}
          </ul>
        </SortableList>
      )}

      <ArchivedSection
        title="Archived categories"
        items={archived}
        onRestore={(category) => {
          update.mutate({ id: category.id, change: { archived: false } });
        }}
      />

      <NameDialog
        open={dialog?.kind === 'add' || dialog?.kind === 'rename'}
        onOpenChange={(open) => {
          if (!open) setDialog(null);
        }}
        title={dialog?.kind === 'rename' ? 'Rename category' : 'Add category'}
        label="Name"
        initialName={dialog?.kind === 'rename' ? dialog.category.name : ''}
        maxLength={120}
        submitLabel={dialog?.kind === 'rename' ? 'Rename' : 'Add category'}
        pendingLabel="Saving…"
        onSubmit={(name) =>
          dialog?.kind === 'rename'
            ? update.mutateAsync({ id: dialog.category.id, change: { name } })
            : create.mutateAsync(name)
        }
      />

      {dialog?.kind === 'delete' ? (
        <ConfirmDeleteDialog
          title={`Delete ${dialog.category.name}?`}
          description="It has no items, so nothing else changes."
          confirmLabel="Delete category"
          doneMessage="Category deleted"
          run={() => remove.mutateAsync(dialog.category.id)}
          onClose={() => {
            setDialog(null);
          }}
        />
      ) : null}
    </section>
  );
}
