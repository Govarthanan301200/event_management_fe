import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

type ChipProps = ComponentProps<'button'> & {
  /** Chosen: gold border and gold-soft fill. Omit for an action chip ("+12 more"). */
  pressed?: boolean;
};

/**
 * A filter or switcher chip (design system: `radius-pill`, `label` text; outline with
 * `ink-muted` text at rest, a 1.5px `gold` border and `gold-soft` fill when chosen).
 */
export function Chip({ pressed, className, children, ...rest }: ChipProps) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      className={cn(
        'inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full border px-3 text-label transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring lg:h-8',
        pressed === true
          ? 'border-[1.5px] border-gold bg-gold-soft text-foreground'
          : 'border-input text-muted-foreground hover:text-foreground',
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}
