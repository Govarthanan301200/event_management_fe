import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { errorMessage } from '@/lib/api-client';
import type { InventoryCategory, InventoryItem } from '../api/inventory-admin.schema';
import { useCreateItem, useUpdateItem } from '../hooks/use-items';
import {
  changedFields,
  itemFormDefaults,
  itemFormSchema,
  toItemInput,
  type ItemForm,
} from '../lib/item-form';
import { ItemFields } from './item-fields';
import { PhotoManager } from './photo-manager';

type ItemEditorProps = {
  item: InventoryItem | null;
  defaultCategoryId: string | null;
  categories: readonly InventoryCategory[];
  online: boolean;
  onCreated: (id: string) => void;
  onDelete: (item: InventoryItem) => void;
  onClose: () => void;
};

/**
 * The form half of the panel. A new item is created on the first save and the panel stays open
 * on it, so photos can be added next (they need the item to exist).
 */
export function ItemEditor({
  item,
  defaultCategoryId,
  categories,
  online,
  onCreated,
  onDelete,
  onClose,
}: ItemEditorProps) {
  const create = useCreateItem();
  const update = useUpdateItem();
  const form = useForm<ItemForm>({
    resolver: zodResolver(itemFormSchema),
    defaultValues: itemFormDefaults(item, defaultCategoryId),
  });
  const { isDirty, isSubmitting } = form.formState;

  const submit = form.handleSubmit(async (values) => {
    try {
      if (item) {
        const before = toItemInput(itemFormDefaults(item, null));
        await update.mutateAsync({
          id: item.id,
          change: changedFields(before, toItemInput(values)),
        });
        toast.success('Saved');
        onClose();
      } else {
        const created = await create.mutateAsync(toItemInput(values));
        toast.success('Item added. Add photos next.');
        onCreated(created.id);
      }
    } catch (error) {
      form.setError('root', { message: errorMessage(error, "Couldn't save the item. Try again.") });
    }
  });

  return (
    <form
      noValidate
      onSubmit={(event) => void submit(event)}
      className="flex min-h-0 flex-1 flex-col"
    >
      <div className="flex flex-1 flex-col gap-6 overflow-y-auto px-6 py-5">
        {item ? (
          <PhotoManager item={item} online={online} />
        ) : (
          <p className="rounded-md border border-dashed border-input px-4 py-3 text-body text-muted-foreground">
            Save the item first, then add photos.
          </p>
        )}
        <ItemFields form={form} item={item} categories={categories} disabled={!online} />
        {form.formState.errors.root ? (
          <p role="alert" className="text-label text-danger">
            ⚠ {form.formState.errors.root.message}
          </p>
        ) : null}
      </div>
      <div className="flex items-center gap-2 border-t border-border bg-card px-6 py-4">
        {item ? (
          <Button
            type="button"
            variant="ghost"
            className="text-danger hover:bg-danger-soft hover:text-danger"
            disabled={!online}
            onClick={() => {
              onDelete(item);
            }}
          >
            Delete item
          </Button>
        ) : null}
        <span className="flex-1" />
        <Button type="button" variant="ghost" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" disabled={!online || isSubmitting || (item !== null && !isDirty)}>
          {isSubmitting ? 'Saving…' : item ? 'Save item' : 'Add item'}
        </Button>
      </div>
    </form>
  );
}
