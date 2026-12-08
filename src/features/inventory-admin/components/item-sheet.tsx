import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import type { InventoryCategory, InventoryItem } from '../api/inventory-admin.schema';
import { useItem } from '../hooks/use-items';
import { ItemEditor } from './item-editor';
import { ListSkeleton, LoadError } from './list-states';

type ItemSheetProps = {
  /** null for a new item. */
  itemId: string | null;
  defaultCategoryId: string | null;
  categories: readonly InventoryCategory[];
  online: boolean;
  onCreated: (id: string) => void;
  onDelete: (item: InventoryItem) => void;
  onClose: () => void;
};

/** S16 edit panel: every item field and the photos, in a right-side sheet like S8. Mount with a `key`. */
export function ItemSheet({ itemId, onClose, ...rest }: ItemSheetProps) {
  const item = useItem(itemId);
  const title = itemId === null ? 'New item' : (item.data?.name ?? 'Edit item');

  let body;
  if (itemId !== null && item.isPending) {
    body = (
      <div className="px-6 py-5">
        <ListSkeleton label="Loading the item" rows={4} />
      </div>
    );
  } else if (itemId !== null && item.isError) {
    body = (
      <div className="px-6 py-5">
        <LoadError message="Couldn't load this item." onRetry={() => void item.refetch()} />
      </div>
    );
  } else {
    body = <ItemEditor item={item.data ?? null} onClose={onClose} {...rest} />;
  }

  return (
    <Sheet
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <SheetContent
        side="right"
        className="w-full gap-0 rounded-l-lg p-0 shadow-overlay sm:max-w-drawer"
        onInteractOutside={(event) => {
          // A toast's Undo (photo removed) sits outside the panel: using it must not close it.
          if (event.target instanceof Element && event.target.closest('[data-sonner-toaster]')) {
            event.preventDefault();
          }
        }}
      >
        <SheetHeader className="border-b border-border px-6 py-5">
          <SheetTitle className="truncate text-title-serif">{title}</SheetTitle>
          <SheetDescription>
            Planners see these details, the photos and the unit on the item card.
          </SheetDescription>
        </SheetHeader>
        {body}
      </SheetContent>
    </Sheet>
  );
}
