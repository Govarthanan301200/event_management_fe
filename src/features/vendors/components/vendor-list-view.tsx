import { Archive, ArrowLeft, Users, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { CategoryIconBadge, categoryIcon } from '@/features/catalogue';
import { cn } from '@/lib/utils';
import type { DirectoryScope, ListTarget } from '../hooks/use-directory-filter';
import { vendorCount, type CategoryTileData } from '../lib/directory';

type ListScope = Exclude<DirectoryScope, { kind: 'grid' }>;

type VendorListViewProps = {
  scope: ListScope;
  tiles: CategoryTileData[];
  total: number;
  archived: number;
  onBack: () => void;
  onSwitch: (target: ListTarget) => void;
  /** The service chips (a category only). */
  filters?: ReactNode;
  /** The cards. */
  children: ReactNode;
};

/**
 * One S3 list (vendors redesign, user choice 2026-12-13): back to the tiles, an icon strip to hop
 * between lists, the list's icon and name, then its filters and cards. Mirrors the Services page.
 */
export function VendorListView({
  scope,
  tiles,
  total,
  archived,
  onBack,
  onSwitch,
  filters,
  children,
}: VendorListViewProps) {
  const category =
    scope.kind === 'category' ? tiles.find((tile) => tile.id === scope.categoryId) : undefined;
  const title = scope.kind === 'archived' ? 'Archived vendors' : (category?.name ?? 'All vendors');
  const count =
    scope.kind === 'archived' ? archived : scope.kind === 'all' ? total : (category?.count ?? 0);

  return (
    <section aria-labelledby="directory-title" className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <Button variant="ghost" onClick={onBack} className="-ml-3">
          <ArrowLeft strokeWidth={1.5} aria-hidden="true" />
          All categories
        </Button>
        <span aria-hidden="true" className="hidden h-6 w-px bg-border sm:block" />
        <nav
          aria-label="Switch category"
          className="-mx-1 min-w-0 flex-1 overflow-x-auto px-1 py-1"
        >
          <ul className="flex gap-1.5">
            <li>
              <StripButton
                Icon={Users}
                label={`All vendors, ${vendorCount(total)}`}
                current={scope.kind === 'all'}
                onClick={() => {
                  onSwitch({ kind: 'all' });
                }}
              />
            </li>
            {tiles.map((tile) => (
              <li key={tile.id}>
                <StripButton
                  Icon={categoryIcon(tile.icon).Icon}
                  label={`${tile.name}, ${vendorCount(tile.count)}`}
                  current={scope.kind === 'category' && scope.categoryId === tile.id}
                  onClick={() => {
                    onSwitch({ kind: 'category', categoryId: tile.id });
                  }}
                />
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <header className="flex items-center gap-4">
        {category ? (
          <CategoryIconBadge icon={category.icon} size="lg" />
        ) : (
          <span
            aria-hidden="true"
            className="inline-flex size-16 shrink-0 items-center justify-center rounded-md bg-gold-soft text-gold"
          >
            {scope.kind === 'archived' ? (
              <Archive className="size-8" strokeWidth={1.5} />
            ) : (
              <Users className="size-8" strokeWidth={1.5} />
            )}
          </span>
        )}
        <div className="flex min-w-0 flex-col gap-0.5">
          <h2 id="directory-title" className="text-title-serif break-words">
            {title}
          </h2>
          <p className="text-body text-muted-foreground">{vendorCount(count)}</p>
        </div>
      </header>
      {filters}
      {children}
    </section>
  );
}

type StripButtonProps = {
  Icon: LucideIcon;
  label: string;
  current: boolean;
  onClick: () => void;
};

function StripButton({ Icon, label, current, onClick }: StripButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-current={current ? 'page' : undefined}
      title={label}
      onClick={onClick}
      className={cn(
        'flex size-11 items-center justify-center rounded-sm border bg-card transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:size-9',
        current
          ? '[border-width:1.5px] border-gold bg-gold-soft text-gold'
          : 'border-border text-muted-foreground hover:border-input hover:text-foreground',
      )}
    >
      <Icon className="size-4.5" strokeWidth={1.5} aria-hidden="true" />
    </button>
  );
}
