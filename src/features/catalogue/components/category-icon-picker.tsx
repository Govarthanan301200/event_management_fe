import { Check } from 'lucide-react';
import { RadioGroup as RadioGroupPrimitive } from 'radix-ui';
import { CATEGORY_ICON_KEYS, type CategoryIconKey } from '../api/catalogue.schema';
import { CATEGORY_ICONS } from '../lib/category-icons';

type CategoryIconPickerProps = {
  value: CategoryIconKey;
  onChange: (value: CategoryIconKey) => void;
  /** Id of the visible label (a FieldLegend or label element). */
  labelledBy: string;
};

/**
 * The icon choice for a category (user request 2026-12-13): a radio group of icon tiles, so arrow
 * keys move between them and Tab leaves the group. Each tile names its icon to screen readers
 * and in a tooltip; the chosen one gets the gold edge and a check, not colour alone.
 */
export function CategoryIconPicker({ value, onChange, labelledBy }: CategoryIconPickerProps) {
  return (
    <RadioGroupPrimitive.Root
      value={value}
      aria-labelledby={labelledBy}
      orientation="horizontal"
      loop
      className="grid grid-cols-6 gap-2 sm:grid-cols-8"
      onValueChange={(next) => {
        const key = CATEGORY_ICON_KEYS.find((candidate) => candidate === next);
        if (key) onChange(key);
      }}
    >
      {CATEGORY_ICON_KEYS.map((key) => {
        const { Icon, label } = CATEGORY_ICONS[key];
        return (
          <RadioGroupPrimitive.Item
            key={key}
            value={key}
            aria-label={label}
            title={label}
            className="relative flex aspect-square min-h-10 items-center justify-center rounded-sm border border-border bg-card text-muted-foreground transition-colors duration-200 hover:border-input hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring data-[state=checked]:[border-width:1.5px] data-[state=checked]:border-gold data-[state=checked]:bg-gold-soft data-[state=checked]:text-gold"
          >
            <Icon className="size-5" strokeWidth={1.5} aria-hidden="true" />
            <RadioGroupPrimitive.Indicator className="absolute -top-1.5 -right-1.5 flex size-4 items-center justify-center rounded-full bg-gold text-card">
              <Check className="size-3" strokeWidth={2.5} aria-hidden="true" />
            </RadioGroupPrimitive.Indicator>
          </RadioGroupPrimitive.Item>
        );
      })}
    </RadioGroupPrimitive.Root>
  );
}
