import { cn } from '@/lib/utils';
import { Chip } from './chip';

export type ChipOption = { id: string; label: string; detail?: string };

type ChipSwitcherProps = {
  /** Accessible name of the group, e.g. "Functions". */
  label: string;
  options: readonly ChipOption[];
  value: string;
  onChange: (id: string) => void;
  className?: string;
};

/**
 * Function switcher for S9 and the S10 cards, and Today (S12) (design system chips): outline at rest, gold border
 * and gold-soft fill when chosen. One chip is always chosen; it scrolls sideways on a phone.
 */
export function ChipSwitcher({ label, options, value, onChange, className }: ChipSwitcherProps) {
  return (
    <div
      role="group"
      aria-label={label}
      className={cn('flex gap-2 overflow-x-auto whitespace-nowrap', className)}
    >
      {options.map((option) => (
        <Chip
          key={option.id}
          pressed={option.id === value}
          onClick={() => {
            onChange(option.id);
          }}
        >
          {option.label}
          {option.detail ? (
            <span className="text-muted-foreground tabular-nums">{option.detail}</span>
          ) : null}
        </Chip>
      ))}
    </div>
  );
}
