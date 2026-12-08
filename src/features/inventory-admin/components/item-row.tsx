import { DragHandle } from '@/components/shared/drag-handle';
import { RowMenu, type RowMenuItem } from '@/components/shared/row-menu';
import { useSortableRow } from '@/hooks/use-sortable-row';
import { formatINR } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { InventoryItem } from '../api/inventory-admin.schema';
import { rateLabel, UNIT_LABELS } from '../lib/item-labels';
import { ItemCover } from './item-cover';
import { VisibilityTag } from './visibility-tag';

type ItemRowProps = {
  item: InventoryItem;
  /** The drag handle shows only while the list can be reordered. */
  sortable: boolean;
  disabled: boolean;
  actions: RowMenuItem[];
  onOpen: () => void;
};

/**
 * One item. ≥1024: photo · name/specs · category · unit · rate · planners · ⋯. Narrower, the
 * category and unit fold into the caption under the name; below 640 the row reads as a card.
 */
export function ItemRow({ item, sortable, disabled, actions, onOpen }: ItemRowProps) {
  const { attachRow, attachHandle, handleProps, style, className, isDragging } = useSortableRow(
    item.id,
  );
  const rate = rateLabel(item.indicativeRate, item.unit);
  const caption = [item.specs, `${item.categoryName} · ${UNIT_LABELS[item.unit]}`]
    .filter(Boolean)
    .join(' · ');
  return (
    <li
      ref={attachRow}
      style={style}
      data-dragging={isDragging}
      className={cn(
        'grid grid-cols-[auto_1fr_auto] items-center gap-3 bg-card px-2 py-2 hover:bg-accent lg:grid-cols-[auto_minmax(0,2fr)_minmax(0,1fr)_6rem_8rem_12rem_auto]',
        className,
      )}
    >
      <span className="flex items-center gap-2">
        {sortable ? (
          <DragHandle
            label={`Reorder ${item.name}`}
            ref={attachHandle}
            {...handleProps}
            disabled={disabled}
          />
        ) : null}
        <ItemCover item={item} className="size-16 sm:size-12" />
      </span>
      <span className="flex min-w-0 flex-col gap-1">
        <button
          type="button"
          onClick={onOpen}
          className="text-body-strong truncate text-left hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          {item.name}
        </button>
        <span className="truncate text-caption text-muted-foreground lg:hidden">{caption}</span>
        {item.specs ? (
          <span className="hidden truncate text-caption text-muted-foreground lg:inline">
            {item.specs}
          </span>
        ) : null}
        <span className="flex flex-wrap items-center gap-2 lg:hidden">
          <VisibilityTag visibility={item.plannerVisibility} />
          {rate ? <span className="text-caption tabular-nums">{rate}</span> : null}
        </span>
      </span>
      <span className="hidden truncate text-body text-muted-foreground lg:inline">
        {item.categoryName}
      </span>
      <span className="hidden text-body text-muted-foreground lg:inline">
        {UNIT_LABELS[item.unit]}
      </span>
      <span className="hidden text-right text-body tabular-nums lg:inline">
        {item.indicativeRate === null ? '—' : formatINR(item.indicativeRate)}
      </span>
      <span className="hidden lg:inline">
        <VisibilityTag visibility={item.plannerVisibility} />
      </span>
      <RowMenu label={`Actions for ${item.name}`} items={actions} />
    </li>
  );
}
