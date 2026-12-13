import { cn } from '@/lib/utils';
import { categoryIcon } from '../lib/category-icons';

const SIZES = {
  sm: { box: 'size-8 rounded-sm', icon: 'size-4' },
  md: { box: 'size-12 rounded-md', icon: 'size-6' },
  lg: { box: 'size-16 rounded-md', icon: 'size-8' },
} as const;

type CategoryIconBadgeProps = {
  icon: string;
  size?: keyof typeof SIZES;
  className?: string;
};

/**
 * A category's icon on a gold-soft square (Services redesign, user choice 2026-12-13).
 * Decorative: the category's name always sits beside it, so it is hidden from screen readers.
 */
export function CategoryIconBadge({ icon, size = 'md', className }: CategoryIconBadgeProps) {
  const { Icon } = categoryIcon(icon);
  return (
    <span
      aria-hidden="true"
      className={cn(
        'inline-flex shrink-0 items-center justify-center bg-gold-soft text-gold',
        SIZES[size].box,
        className,
      )}
    >
      <Icon className={SIZES[size].icon} strokeWidth={1.5} />
    </span>
  );
}
