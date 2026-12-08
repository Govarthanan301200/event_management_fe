import { DragHandle } from '@/components/shared/drag-handle';
import { RowMenu, type RowMenuItem } from '@/components/shared/row-menu';
import { Tag } from '@/components/shared/tag';
import { useSortableRow } from '@/hooks/use-sortable-row';
import { cn } from '@/lib/utils';
import type { AdminContact } from '../api/inventory-admin.schema';

type ContactRowProps = {
  contact: AdminContact;
  isDefault: boolean;
  disabled: boolean;
  actions: RowMenuItem[];
};

export function ContactRow({ contact, isDefault, disabled, actions }: ContactRowProps) {
  const { attachRow, attachHandle, handleProps, style, className, isDragging } = useSortableRow(
    contact.id,
  );
  return (
    <li
      ref={attachRow}
      style={style}
      data-dragging={isDragging}
      className={cn('flex min-h-14 items-center gap-2 bg-card px-2 py-2', className)}
    >
      <DragHandle
        label={`Reorder ${contact.label}`}
        ref={attachHandle}
        {...handleProps}
        disabled={disabled}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="flex min-w-0 items-center gap-2">
          <span className="text-body-strong truncate">{contact.label}</span>
          {isDefault ? <Tag>Default</Tag> : null}
        </span>
        <span className="text-caption text-muted-foreground tabular-nums">
          {contact.phone} · WhatsApp: {contact.whatsappNumber ?? 'same number'}
        </span>
      </div>
      <RowMenu label={`Actions for ${contact.label}`} items={actions} />
    </li>
  );
}
