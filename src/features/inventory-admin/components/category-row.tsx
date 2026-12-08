import { DragHandle } from '@/components/shared/drag-handle';
import { RowMenu, type RowMenuItem } from '@/components/shared/row-menu';
import { useSortableRow } from '@/hooks/use-sortable-row';
import { cn } from '@/lib/utils';
import type { InventoryCategory } from '../api/inventory-admin.schema';
import { categoryCounts } from '../lib/category-labels';

type CategoryRowProps = { category: InventoryCategory; actions: RowMenuItem[]; disabled: boolean };

export function CategoryRow({ category, actions, disabled }: CategoryRowProps) {
  const { attachRow, attachHandle, handleProps, style, className, isDragging } = useSortableRow(
    category.id,
  );
  return (
    <li
      ref={attachRow}
      style={style}
      data-dragging={isDragging}
      className={cn('flex min-h-11 items-center gap-2 bg-card px-2', className)}
    >
      <DragHandle
        label={`Reorder ${category.name}`}
        ref={attachHandle}
        {...handleProps}
        disabled={disabled}
      />
      <span className="min-w-0 flex-1 truncate text-body">{category.name}</span>
      <span className="shrink-0 text-caption text-muted-foreground tabular-nums">
        {categoryCounts(category)}
      </span>
      <RowMenu label={`Actions for ${category.name}`} items={actions} />
    </li>
  );
}
