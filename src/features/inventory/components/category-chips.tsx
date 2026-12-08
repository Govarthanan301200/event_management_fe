import { useState } from 'react';
import { Chip } from '@/components/shared/chip';
import { useMediaQuery } from '@/hooks/use-media-query';
import { cn } from '@/lib/utils';
import type { InventoryCategoryChip } from '../api/inventory.schema';
import { chipRow, totalItems } from '../lib/category-chips';

type CategoryChipsProps = {
  categories: readonly InventoryCategoryChip[];
  selectedId: string | undefined;
  onSelect: (id: string | null) => void;
};

/**
 * S15 category chips (spec §16 wireframe): All, then the categories with items. From 640px they
 * wrap, a handful at a time with "+N more". On phones every chip sits in one row that scrolls
 * sideways (the S9 and S12 chip pattern), so the items start right below.
 */
export function CategoryChips({ categories, selectedId, onSelect }: CategoryChipsProps) {
  const wide = useMediaQuery('(min-width: 640px)');
  const [expanded, setExpanded] = useState(false);
  const row = chipRow(categories, selectedId, expanded || !wide);
  return (
    <div
      role="group"
      aria-label="Categories"
      className={cn(
        'flex gap-2',
        wide ? 'flex-wrap' : '-mx-4 scroll-px-4 overflow-x-auto px-4 whitespace-nowrap',
      )}
    >
      <Chip
        pressed={selectedId === undefined}
        onClick={() => {
          onSelect(null);
        }}
      >
        All <span className="text-muted-foreground tabular-nums">{totalItems(categories)}</span>
      </Chip>
      {row.shown.map((category) => (
        <Chip
          key={category.id}
          pressed={category.id === selectedId}
          onClick={() => {
            onSelect(category.id);
          }}
        >
          {category.name}{' '}
          <span className="text-muted-foreground tabular-nums">{category.itemCount}</span>
        </Chip>
      ))}
      {row.more > 0 ? (
        <Chip
          aria-expanded={false}
          onClick={() => {
            setExpanded(true);
          }}
        >
          +{row.more} more
        </Chip>
      ) : null}
      {expanded && wide ? (
        <Chip
          aria-expanded
          onClick={() => {
            setExpanded(false);
          }}
        >
          Show fewer
        </Chip>
      ) : null}
    </div>
  );
}
