import { ImageOff } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { InventoryItem } from '../api/inventory-admin.schema';

type ItemCoverProps = { item: Pick<InventoryItem, 'name' | 'photos'>; className?: string };

/** The cover (first) photo, or a quiet placeholder. Decorative: the name sits beside it. */
export function ItemCover({ item, className }: ItemCoverProps) {
  const cover = item.photos[0];
  return (
    <span
      className={cn(
        'flex shrink-0 items-center justify-center overflow-hidden rounded-sm border border-border bg-muted',
        className,
      )}
    >
      {cover ? (
        <img src={cover.url} alt="" loading="lazy" className="size-full object-cover" />
      ) : (
        <ImageOff className="size-4 text-subtle-foreground" strokeWidth={1.5} aria-hidden="true" />
      )}
    </span>
  );
}
