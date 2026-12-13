import { Users } from 'lucide-react';
import { CategoryIconBadge } from '@/features/catalogue';
import { cn } from '@/lib/utils';
import { initials, topServicesLabel, vendorCount, type CategoryTileData } from '../lib/directory';

const TILE =
  'flex min-h-40 w-full flex-col gap-3 rounded-md border p-4 text-left transition-colors duration-200 hover:border-input focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:min-h-44 sm:p-5';

type VendorCategoryTileProps = { tile: CategoryTileData; onOpen: () => void };

/**
 * One S3 category tile (vendors redesign 2026-12-13): its icon, the initials of up to 3 of its
 * vendors, its vendor count and the services most of them offer. A category with no vendors yet
 * is dashed, and still opens (its empty list says how to add one).
 */
export function VendorCategoryTile({ tile, onOpen }: VendorCategoryTileProps) {
  const empty = tile.count === 0;
  const extra = tile.count - tile.sample.length;
  return (
    <button
      type="button"
      onClick={onOpen}
      className={cn(TILE, empty ? 'border-dashed border-border' : 'border-border bg-card')}
    >
      <span className="flex w-full items-start justify-between gap-2">
        <CategoryIconBadge icon={tile.icon} />
        {tile.sample.length > 0 ? (
          <span aria-hidden="true" className="flex items-center pl-2">
            {tile.sample.map((vendor) => (
              <span
                key={vendor.id}
                className="-ml-2 flex size-7 items-center justify-center rounded-full border-2 border-card bg-muted text-overline font-bold tracking-normal text-muted-foreground"
              >
                {initials(vendor.name)}
              </span>
            ))}
            {extra > 0 ? (
              <span className="-ml-2 flex h-7 min-w-7 items-center justify-center rounded-full border-2 border-card bg-muted px-1.5 text-overline font-semibold tracking-normal text-muted-foreground tabular-nums">
                +{extra}
              </span>
            ) : null}
          </span>
        ) : null}
      </span>
      <span className="flex flex-col gap-0.5">
        <span className="text-body font-semibold">{tile.name}</span>
        <span className="text-caption text-muted-foreground">
          {empty ? 'No vendors yet' : vendorCount(tile.count)}
        </span>
      </span>
      <span
        className="mt-auto line-clamp-2 text-caption text-muted-foreground"
        title={empty ? undefined : topServicesLabel(tile)}
      >
        {empty ? 'Add a vendor who offers these services' : topServicesLabel(tile)}
      </span>
    </button>
  );
}

type AllVendorsTileProps = { total: number; onOpen: () => void };

/** The first tile: every active vendor, by name. */
export function AllVendorsTile({ total, onOpen }: AllVendorsTileProps) {
  return (
    <button type="button" onClick={onOpen} className={cn(TILE, 'border-border bg-card')}>
      <span
        aria-hidden="true"
        className="inline-flex size-12 items-center justify-center rounded-md bg-gold-soft text-gold"
      >
        <Users className="size-6" strokeWidth={1.5} />
      </span>
      <span className="flex flex-col gap-0.5">
        <span className="text-body font-semibold">All vendors</span>
        <span className="text-caption text-muted-foreground">{vendorCount(total)}</span>
      </span>
      <span className="mt-auto text-caption text-muted-foreground">Every vendor, by name</span>
    </button>
  );
}
