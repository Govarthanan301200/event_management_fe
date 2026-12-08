import { DragHandle } from '@/components/shared/drag-handle';
import { RowMenu, type RowMenuItem } from '@/components/shared/row-menu';
import { Tag } from '@/components/shared/tag';
import { useSortableRow } from '@/hooks/use-sortable-row';
import { cn } from '@/lib/utils';
import type { Photo } from '../api/inventory-admin.schema';

type PhotoTileProps = {
  photo: Photo;
  itemName: string;
  position: number;
  disabled: boolean;
  actions: RowMenuItem[];
};

/** One photo: drag to reorder (or the ⋯ menu); the first is the cover. */
export function PhotoTile({ photo, itemName, position, disabled, actions }: PhotoTileProps) {
  const { attachRow, attachHandle, handleProps, style, className, isDragging } = useSortableRow(
    photo.fileId,
  );
  const name = `Photo ${String(position + 1)}`;
  return (
    <li
      ref={attachRow}
      style={style}
      data-dragging={isDragging}
      className={cn(
        'relative aspect-square overflow-hidden rounded-md border border-border bg-muted',
        className,
      )}
    >
      <img
        src={photo.url}
        alt={position === 0 ? `${itemName}, cover photo` : `${itemName}, ${name.toLowerCase()}`}
        loading="lazy"
        className="size-full object-cover"
      />
      <span className="absolute inset-x-1 top-1 flex items-center justify-between gap-1">
        <DragHandle
          label={`Reorder ${name.toLowerCase()}`}
          ref={attachHandle}
          {...handleProps}
          disabled={disabled}
          className="bg-card/90"
        />
        <span className="rounded-sm bg-card/90">
          <RowMenu label={`Actions for ${name.toLowerCase()}`} items={actions} />
        </span>
      </span>
      {position === 0 ? (
        <span className="absolute bottom-1 left-1">
          <Tag className="bg-card text-foreground">Cover</Tag>
        </span>
      ) : null}
    </li>
  );
}

type UploadingTileProps = { preview: string };

/** A photo on its way: the local preview, with the upload sweep line (LogoField pattern). */
export function UploadingTile({ preview }: UploadingTileProps) {
  return (
    <li className="relative aspect-square overflow-hidden rounded-md border border-border bg-muted">
      <img src={preview} alt="" className="size-full object-cover opacity-60" />
      <span className="sr-only">Uploading a photo…</span>
      <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-0.5 overflow-hidden">
        <span className="block h-full animate-upload-sweep w-1/3 bg-gold" />
      </span>
    </li>
  );
}
