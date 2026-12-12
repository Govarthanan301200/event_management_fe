import { useState } from 'react';
import { toast } from 'sonner';
import { SortableList } from '@/components/shared/sortable-list';
import { Button } from '@/components/ui/button';
import { useOnline } from '@/hooks/use-online';
import { errorMessage } from '@/lib/api-client';
import { moveBy, moveTo } from '@/lib/order';
import type { InventoryItem } from '../api/inventory-admin.schema';
import { useCategories } from '../hooks/use-categories';
import { useDeleteItem, useItems, useReorderItems, useUpdateItem } from '../hooks/use-items';
import { useItemView } from '../hooks/use-item-view';
import { canReorder, isFiltered } from '../lib/item-view';
import { ConfirmDeleteDialog } from './confirm-delete-dialog';
import { ItemFilters } from './item-filters';
import { ItemCard } from './item-card';
import { ItemSheet } from './item-sheet';
import { EmptyState, ListSkeleton, LoadError } from './list-states';

/**
 * S16 Inventory items (spec §16): photo, name, category, unit, rate and visibility, with an edit
 * panel for every field and the photos. Hidden items never reach planners.
 */
/** Cards wrap at 14rem or wider: one column on phones, up to five on a wide screen. */
const ITEM_GRID = 'grid grid-cols-[repeat(auto-fill,minmax(14rem,1fr))] gap-4';

export function ItemsPage() {
  const itemView = useItemView();
  const { filter, view } = itemView;
  const categories = useCategories();
  const items = useItems(filter);
  const update = useUpdateItem();
  const reorder = useReorderItems(filter);
  const remove = useDeleteItem();
  const online = useOnline();
  const [deleting, setDeleting] = useState<InventoryItem | null>(null);
  const sortable = canReorder(filter);

  const setVisible = (item: InventoryItem, visible: boolean) => {
    update.mutate(
      { id: item.id, change: { visible } },
      {
        onSuccess: () => {
          toast(
            visible ? `${item.name} is shown to planners` : `${item.name} is hidden from planners`,
          );
        },
        onError: (error) => {
          toast.error(errorMessage(error, `Couldn't change ${item.name}. Try again.`));
        },
      },
    );
  };

  let body;
  if (items.isPending)
    body = (
      <ListSkeleton
        label="Loading items"
        rows={8}
        className={ITEM_GRID}
        rowClassName="h-auto aspect-4/5"
      />
    );
  else if (items.isError) {
    body = <LoadError message="Couldn't load the items." onRetry={() => void items.refetch()} />;
  } else if (items.data.length === 0 && isFiltered(filter)) {
    body = (
      <EmptyState
        title="No items match"
        action={
          <Button variant="outline" onClick={itemView.clearFilters}>
            Clear filters
          </Button>
        }
      >
        Try another category or search.
      </EmptyState>
    );
  } else if (items.data.length === 0) {
    body = (
      <EmptyState title="Add your first item">
        Planners see an item once you show it. Start with a name, a category and a photo.
      </EmptyState>
    );
  } else {
    const list = items.data;
    const ids = list.map((item) => item.id);
    const rows = (
      <ul aria-label="Inventory items" className={ITEM_GRID}>
        {list.map((item, index) => (
          <ItemCard
            key={item.id}
            item={item}
            sortable={sortable}
            disabled={!online}
            onOpen={() => {
              itemView.openItem(item.id);
            }}
            actions={[
              {
                label: 'Edit',
                onSelect: () => {
                  itemView.openItem(item.id);
                },
              },
              {
                label: item.visible ? 'Hide from planners' : 'Show to planners',
                disabled: !online,
                onSelect: () => {
                  setVisible(item, !item.visible);
                },
              },
              ...(sortable
                ? [
                    {
                      label: 'Move earlier',
                      disabled: !online || index === 0,
                      onSelect: () => {
                        reorder.mutate(moveBy(ids, item.id, -1));
                      },
                    },
                    {
                      label: 'Move later',
                      disabled: !online || index === list.length - 1,
                      onSelect: () => {
                        reorder.mutate(moveBy(ids, item.id, 1));
                      },
                    },
                  ]
                : []),
              {
                label: 'Delete',
                tone: 'danger' as const,
                disabled: !online,
                onSelect: () => {
                  setDeleting(item);
                },
              },
            ]}
          />
        ))}
      </ul>
    );
    body = sortable ? (
      <SortableList
        ids={ids}
        layout="grid"
        nameOf={(id) => list.find((item) => item.id === id)?.name ?? 'item'}
        onMove={(id, overId) => {
          reorder.mutate(moveTo(ids, id, overId));
        }}
      >
        {rows}
      </SortableList>
    ) : (
      rows
    );
  }

  return (
    <section aria-labelledby="items-heading" className="flex flex-col gap-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1 id="items-heading" className="text-heading">
            Inventory items
          </h1>
          <p className="text-body text-muted-foreground">
            The shared stock every planning company can browse.
          </p>
        </div>
        <Button
          disabled={!online}
          onClick={() => {
            itemView.openItem('new');
          }}
        >
          Add item
        </Button>
      </header>
      <ItemFilters
        filter={filter}
        categories={categories.data ?? []}
        onCategory={itemView.setCategory}
        onSearch={itemView.setSearch}
        onVisibility={itemView.setVisibility}
      />
      {!sortable && items.data && items.data.length > 1 ? (
        <p className="text-caption text-muted-foreground">
          Choose one category to change the order.
        </p>
      ) : null}
      {body}
      {view.item ? (
        <ItemSheet
          key={view.item}
          itemId={view.item === 'new' ? null : view.item}
          defaultCategoryId={filter.categoryId}
          categories={categories.data ?? []}
          online={online}
          onCreated={itemView.replaceItem}
          onDelete={setDeleting}
          onClose={itemView.closeItem}
        />
      ) : null}
      {deleting ? (
        <ConfirmDeleteDialog
          title={`Delete ${deleting.name}?`}
          description="Planners stop seeing it at once, and its photos are removed. This can't be undone."
          confirmLabel="Delete item"
          doneMessage="Item deleted"
          run={() => remove.mutateAsync(deleting.id)}
          onDeleted={() => {
            if (view.item === deleting.id) itemView.closeItem();
          }}
          onClose={() => {
            setDeleting(null);
          }}
        />
      ) : null}
    </section>
  );
}
