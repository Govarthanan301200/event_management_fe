import { DragHandle } from '@/components/shared/drag-handle';
import { RowMenu, type RowMenuItem } from '@/components/shared/row-menu';
import { useSortableRow } from '@/hooks/use-sortable-row';
import { formatINR } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { InventoryItem } from '../api/inventory-admin.schema';
import { UNIT_LABELS } from '../lib/item-labels';
import { ItemCover } from './item-cover';
import { VisibilityTag } from './visibility-tag';

type ItemCardProps = {
  item: InventoryItem;
  /** The drag handle shows only while the list can be reordered. */
  sortable: boolean;
  disabled: boolean;
  actions: RowMenuItem[];
  onOpen: () => void;
};

/**
 * One item as a card in the S16 grid: the cover photo with what planners see, then the name,
 * specs, category · unit and the rate. The whole card opens the edit panel (the name is the
 * button; its overlay stretches over the card), while the drag handle and ⋯ menu sit above it.
 */
export function ItemCard({ item, sortable, disabled, actions, onOpen }: ItemCardProps) {
  const { attachRow, attachHandle, handleProps, style, className, isDragging } = useSortableRow(
    item.id,
  );
  return (
    <li
      ref={attachRow}
      style={style}
      data-dragging={isDragging}
      className={cn(
        'relative flex flex-col overflow-hidden rounded-md border border-border bg-card transition-colors duration-200 hover:border-input',
        className,
      )}
    >
      <div className="relative">
        <ItemCover item={item} className="aspect-4/3 w-full rounded-none border-0 border-b" />
        <span className="absolute top-2 left-2">
          <VisibilityTag visibility={item.plannerVisibility} />
        </span>
      </div>
      <div className="flex flex-1 flex-col gap-1 p-3">
        <button
          type="button"
          onClick={onOpen}
          className="text-body-strong line-clamp-2 text-left after:absolute after:inset-0 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          {item.name}
        </button>
        {item.specs ? (
          <span className="truncate text-caption text-muted-foreground" title={item.specs}>
            {item.specs}
          </span>
        ) : null}
        <span className="truncate text-caption text-muted-foreground">
          {item.categoryName} · {UNIT_LABELS[item.unit]}
        </span>
        <div className="mt-auto flex items-center gap-2 pt-2">
          {item.indicativeRate === null ? (
            <span className="text-body">
              <span aria-hidden="true" className="text-muted-foreground">
                —
              </span>
              <span className="sr-only">No rate</span>
            </span>
          ) : (
            <span className="text-body">
              <span className="font-semibold tabular-nums">{formatINR(item.indicativeRate)}</span>
              <span className="text-caption text-muted-foreground">
                {' '}
                / {UNIT_LABELS[item.unit]}
              </span>
            </span>
          )}
          <span className="relative z-10 ml-auto flex items-center gap-1">
            {sortable ? (
              <DragHandle
                label={`Reorder ${item.name}`}
                ref={attachHandle}
                {...handleProps}
                disabled={disabled}
              />
            ) : null}
            <RowMenu label={`Actions for ${item.name}`} items={actions} />
          </span>
        </div>
      </div>
    </li>
  );
}
