import { ImageOff } from 'lucide-react';
import { cn } from '@/lib/utils';

type ItemPhotoProps = { url: string | undefined; className?: string };

/**
 * An item photo at 4:3, lazy-loaded (no thumbnails: SPEC-GAP in files.rules.ts), or the quiet
 * placeholder the S16 list uses. Decorative: the item's name is always beside it.
 */
export function ItemPhoto({ url, className }: ItemPhotoProps) {
  return (
    <span
      className={cn(
        'flex aspect-4/3 shrink-0 items-center justify-center overflow-hidden bg-muted',
        className,
      )}
    >
      {url ? (
        <img src={url} alt="" loading="lazy" className="size-full object-cover" />
      ) : (
        <ImageOff className="size-6 text-subtle-foreground" strokeWidth={1.5} aria-hidden="true" />
      )}
    </span>
  );
}
