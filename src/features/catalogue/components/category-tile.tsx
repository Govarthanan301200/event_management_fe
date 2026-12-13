import type { CSSProperties, ReactNode, Ref } from 'react';
import { DragHandle } from '@/components/shared/drag-handle';
import { useSortableRow } from '@/hooks/use-sortable-row';
import { cn } from '@/lib/utils';
import { PARAMETER_LABEL, type CatalogueCategory } from '../api/catalogue.schema';
import { matchSummary, serviceCountLabel } from '../lib/category-search';
import { PARAMETER_ICON } from '../lib/parameters';
import { CategoryIconBadge } from './category-icon-badge';

type CategoryTileProps = {
  category: CatalogueCategory;
  onOpen: (categoryId: string) => void;
  /** Services that matched the search, shown as "Matches: …". */
  matches?: readonly string[];
};

/** One S2 grid tile: icon, name, service count and parameters. Opens the category. */
export function CategoryTile({ category, onOpen, matches = [] }: CategoryTileProps) {
  return (
    <TileFrame>
      <TileButton category={category} onOpen={onOpen} matches={matches} />
    </TileFrame>
  );
}

/** A tile in the unfiltered grid, with a grip to drag it (spec §8 drag reorder). */
export function SortableCategoryTile({ category, onOpen }: CategoryTileProps) {
  const { attachRow, attachHandle, handleProps, style, className, isDragging } = useSortableRow(
    category.id,
  );
  return (
    <TileFrame ref={attachRow} style={style} className={className} dragging={isDragging}>
      <TileButton category={category} onOpen={onOpen} matches={[]} />
      <DragHandle
        label={`Reorder ${category.name}`}
        ref={attachHandle}
        className="absolute top-3 right-3"
        {...handleProps}
      />
    </TileFrame>
  );
}

type TileFrameProps = {
  children: ReactNode;
  ref?: Ref<HTMLLIElement>;
  style?: CSSProperties;
  className?: string;
  dragging?: boolean;
};

function TileFrame({ children, ref, style, className, dragging = false }: TileFrameProps) {
  return (
    <li
      ref={ref}
      style={style}
      data-dragging={dragging}
      className={cn('relative rounded-md', className)}
    >
      {children}
    </li>
  );
}

type TileButtonProps = {
  category: CatalogueCategory;
  onOpen: (categoryId: string) => void;
  matches: readonly string[];
};

function TileButton({ category, onOpen, matches }: TileButtonProps) {
  const archived = category.archivedAt !== null;
  return (
    <button
      type="button"
      onClick={() => {
        onOpen(category.id);
      }}
      className={cn(
        'flex h-full min-h-44 w-full flex-col items-start gap-3 rounded-md border border-border bg-card p-4 text-left transition-colors duration-120 hover:border-input focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:p-5',
        archived && 'bg-muted',
      )}
    >
      <CategoryIconBadge icon={category.icon} className={cn(archived && 'opacity-60')} />
      <span className="flex min-w-0 flex-col gap-1 pr-4">
        <span className="text-body font-semibold break-words">{category.name}</span>
        <span className="text-caption text-muted-foreground">
          {archived ? 'Archived · ' : ''}
          {serviceCountLabel(category)}
        </span>
      </span>
      {matches.length > 0 ? (
        <span className="text-caption font-semibold text-gold">
          Matches: {matchSummary(matches)}
        </span>
      ) : null}
      <span className="mt-auto flex flex-wrap gap-1.5">
        {category.parameters.map((key) => {
          const Icon = PARAMETER_ICON[key];
          return (
            <span
              key={key}
              className="inline-flex h-6 items-center gap-1 rounded-full bg-muted px-2 text-caption font-semibold text-muted-foreground"
            >
              <Icon className="size-3.5" strokeWidth={1.5} aria-hidden="true" />
              {PARAMETER_LABEL[key]}
            </span>
          );
        })}
      </span>
    </button>
  );
}
