import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Field, FieldError, FieldLabel, FieldLegend, FieldSet } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { errorMessage } from '@/lib/api-client';
import {
  categoryEditFormSchema,
  type CategoryEditForm,
  type CatalogueCategory,
} from '../api/catalogue.schema';
import type { CategoryChange } from '../api/catalogue.api';
import { useUpdateCategory } from '../hooks/use-catalogue';
import { categoryIconKey } from '../lib/category-icons';
import { CategoryIconPicker } from './category-icon-picker';

type EditCategoryDialogProps = {
  category: CatalogueCategory;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

/** Rename a category and choose its icon (user request 2026-12-13) in one dialog. */
export function EditCategoryDialog({ category, open, onOpenChange }: EditCategoryDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        {/* Content unmounts when closed, so the form starts from the saved values each time. */}
        <EditCategoryForm
          category={category}
          onDone={() => {
            onOpenChange(false);
          }}
        />
      </DialogContent>
    </Dialog>
  );
}

type EditCategoryFormProps = { category: CatalogueCategory; onDone: () => void };

function EditCategoryForm({ category, onDone }: EditCategoryFormProps) {
  const update = useUpdateCategory();
  const form = useForm<CategoryEditForm>({
    resolver: zodResolver(categoryEditFormSchema),
    defaultValues: { name: category.name, icon: categoryIconKey(category.icon) },
  });
  const error = form.formState.errors.name;

  const submit = form.handleSubmit(async ({ name, icon }) => {
    // Only what changed, so a rename never rewrites the icon and an icon change never re-checks the name.
    const change: CategoryChange = {
      ...(name.trim() === category.name ? {} : { name: name.trim() }),
      ...(icon === category.icon ? {} : { icon }),
    };
    if (Object.keys(change).length === 0) {
      onDone();
      return;
    }
    try {
      await update.mutateAsync({ id: category.id, change });
      onDone();
    } catch (failure) {
      form.setError('name', { message: errorMessage(failure, "Couldn't save. Try again.") });
    }
  });

  return (
    <form noValidate onSubmit={(event) => void submit(event)} className="flex flex-col gap-6">
      <DialogHeader>
        <DialogTitle className="text-title-serif">Edit category</DialogTitle>
      </DialogHeader>
      <Field data-invalid={error ? true : undefined}>
        <FieldLabel htmlFor="edit-category-name">Category name</FieldLabel>
        <Input
          id="edit-category-name"
          autoComplete="off"
          maxLength={120}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? 'edit-category-name-error' : undefined}
          {...form.register('name')}
        />
        {error ? <FieldError id="edit-category-name-error">{error.message}</FieldError> : null}
      </Field>
      <FieldSet>
        <FieldLegend id="edit-category-icon-label" variant="label">
          Icon
        </FieldLegend>
        <Controller
          control={form.control}
          name="icon"
          render={({ field }) => (
            <CategoryIconPicker
              labelledBy="edit-category-icon-label"
              value={field.value}
              onChange={field.onChange}
            />
          )}
        />
      </FieldSet>
      <DialogFooter>
        <Button type="button" variant="ghost" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? 'Saving…' : 'Save category'}
        </Button>
      </DialogFooter>
    </form>
  );
}
