import { Controller, useFormState, useWatch, type UseFormReturn } from 'react-hook-form';
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import type { InventoryCategory, InventoryItem } from '../api/inventory-admin.schema';
import { UNIT_LABELS, UNIT_OPTIONS } from '../lib/item-labels';
import type { ItemForm } from '../lib/item-form';

type ItemFieldsProps = {
  form: UseFormReturn<ItemForm>;
  item: InventoryItem | null;
  categories: readonly InventoryCategory[];
  disabled: boolean;
};

const chip =
  'h-9 rounded-full border border-input px-3 text-label text-muted-foreground transition-colors duration-200 data-[state=on]:border-gold data-[state=on]:bg-gold-soft data-[state=on]:text-foreground';

/** Spec §16 item fields, in its order after the photos. */
export function ItemFields({ form, item, categories, disabled }: ItemFieldsProps) {
  // A subscription of its own: the React Compiler memoises this component on its props, so
  // reading form.formState here would miss new errors.
  const { errors } = useFormState({ control: form.control });
  const [unit, description, categoryId] = useWatch({
    control: form.control,
    name: ['unit', 'description', 'categoryId'],
  });
  // New items go into active categories; an item already in an archived one keeps it.
  const choices = categories.filter(
    (category) => !category.archivedAt || category.id === item?.categoryId,
  );
  const categoryArchived = categories.some(
    (category) => category.id === categoryId && category.archivedAt,
  );
  const described = (id: string, hasError: boolean, help?: string) =>
    [help, hasError ? `${id}-error` : undefined].filter(Boolean).join(' ') || undefined;

  return (
    <fieldset disabled={disabled} className="flex flex-col gap-5">
      <Field data-invalid={errors.name ? true : undefined}>
        <FieldLabel htmlFor="item-name">Name</FieldLabel>
        <Input
          id="item-name"
          placeholder="Crystal chandelier"
          aria-invalid={errors.name ? true : undefined}
          aria-describedby={described('item-name', Boolean(errors.name))}
          {...form.register('name')}
        />
        {errors.name ? <FieldError id="item-name-error">{errors.name.message}</FieldError> : null}
      </Field>

      <Field data-invalid={errors.categoryId ? true : undefined}>
        <FieldLabel htmlFor="item-category">Category</FieldLabel>
        <Controller
          control={form.control}
          name="categoryId"
          render={({ field }) => (
            <Select value={field.value} onValueChange={field.onChange} disabled={disabled}>
              <SelectTrigger
                id="item-category"
                className="h-10 w-full"
                aria-invalid={errors.categoryId ? true : undefined}
                aria-describedby={described('item-category', Boolean(errors.categoryId))}
              >
                <SelectValue placeholder="Choose a category" />
              </SelectTrigger>
              <SelectContent>
                {choices.map((category) => (
                  <SelectItem key={category.id} value={category.id}>
                    {category.archivedAt ? `${category.name} (archived)` : category.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        />
        {errors.categoryId ? (
          <FieldError id="item-category-error">{errors.categoryId.message}</FieldError>
        ) : null}
      </Field>

      <Field>
        <FieldLabel id="item-unit-label">Unit</FieldLabel>
        <Controller
          control={form.control}
          name="unit"
          render={({ field }) => (
            <ToggleGroup
              type="single"
              aria-labelledby="item-unit-label"
              value={field.value}
              onValueChange={(value) => {
                // Pressing the chosen unit again sends '': a unit is always required.
                if (value) field.onChange(value);
              }}
              className="flex-wrap justify-start gap-2"
            >
              {UNIT_OPTIONS.map((option) => (
                <ToggleGroupItem key={option.value} value={option.value} className={chip}>
                  {option.label}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          )}
        />
      </Field>

      <Field data-invalid={errors.specs ? true : undefined}>
        <FieldLabel htmlFor="item-specs">Size or specs (optional)</FieldLabel>
        <Input
          id="item-specs"
          placeholder="Ø 4 ft, 24 arms"
          aria-invalid={errors.specs ? true : undefined}
          aria-describedby={described('item-specs', Boolean(errors.specs))}
          {...form.register('specs')}
        />
        {errors.specs ? (
          <FieldError id="item-specs-error">{errors.specs.message}</FieldError>
        ) : null}
      </Field>

      <Field data-invalid={errors.description ? true : undefined}>
        <FieldLabel htmlFor="item-description">Short description (optional)</FieldLabel>
        <Textarea
          id="item-description"
          rows={3}
          aria-invalid={errors.description ? true : undefined}
          aria-describedby={described(
            'item-description',
            Boolean(errors.description),
            'item-description-count',
          )}
          {...form.register('description')}
        />
        <FieldDescription id="item-description-count" className="tabular-nums">
          {description.length} of 500
        </FieldDescription>
        {errors.description ? (
          <FieldError id="item-description-error">{errors.description.message}</FieldError>
        ) : null}
      </Field>

      <Field data-invalid={errors.rate ? true : undefined}>
        <FieldLabel htmlFor="item-rate">Indicative rate (optional)</FieldLabel>
        <div className="flex items-center gap-2">
          <span className="text-body text-muted-foreground" aria-hidden="true">
            ₹
          </span>
          <Input
            id="item-rate"
            inputMode="numeric"
            className="w-40 text-right tabular-nums"
            aria-invalid={errors.rate ? true : undefined}
            aria-describedby={described('item-rate', Boolean(errors.rate), 'item-rate-unit')}
            {...form.register('rate')}
          />
          <span id="item-rate-unit" className="text-body text-muted-foreground">
            per {UNIT_LABELS[unit]}
          </span>
        </div>
        {errors.rate ? <FieldError id="item-rate-error">{errors.rate.message}</FieldError> : null}
      </Field>

      <Controller
        control={form.control}
        name="visible"
        render={({ field }) => (
          <Field orientation="horizontal" className="items-start justify-between gap-4">
            <div className="flex flex-col gap-1">
              <FieldLabel htmlFor="item-visible">Visible to planners</FieldLabel>
              <FieldDescription id="item-visible-help">
                {categoryArchived
                  ? "Its category is archived, so planners don't see it."
                  : 'Planners can see and enquire about this item.'}
              </FieldDescription>
            </div>
            <Switch
              id="item-visible"
              checked={field.value}
              onCheckedChange={field.onChange}
              aria-describedby="item-visible-help"
            />
          </Field>
        )}
      />
    </fieldset>
  );
}
