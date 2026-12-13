import { ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { ListTarget } from '../hooks/use-directory-filter';
import { vendorCount, type CategoryTileData } from '../lib/directory';
import { AllVendorsTile, VendorCategoryTile } from './vendor-category-tile';

type VendorCategoryGridProps = {
  tiles: CategoryTileData[];
  total: number;
  archived: number;
  onOpen: (target: ListTarget) => void;
};

/**
 * S3 overview (vendors redesign, user choice 2026-12-13): "All vendors", then a tile per active
 * category in catalogue order (core rule 2: a vendor counts under every category it serves).
 * The order is the Services page's; it isn't dragged here.
 */
export function VendorCategoryGrid({ tiles, total, archived, onOpen }: VendorCategoryGridProps) {
  return (
    <div className="flex flex-col gap-4">
      <p className="text-body text-muted-foreground">
        {vendorCount(total)}. A vendor shows under every category its services belong to.
      </p>
      <ul
        aria-label="Categories"
        className="grid grid-cols-2 gap-3 sm:grid-cols-[repeat(auto-fill,minmax(13.5rem,1fr))] sm:gap-4"
      >
        <li className="flex">
          <AllVendorsTile
            total={total}
            onOpen={() => {
              onOpen({ kind: 'all' });
            }}
          />
        </li>
        {tiles.map((tile) => (
          <li key={tile.id} className="flex">
            <VendorCategoryTile
              tile={tile}
              onOpen={() => {
                onOpen({ kind: 'category', categoryId: tile.id });
              }}
            />
          </li>
        ))}
      </ul>
      {archived > 0 ? (
        <Button
          variant="ghost"
          className="-ml-3 self-start text-muted-foreground"
          onClick={() => {
            onOpen({ kind: 'archived' });
          }}
        >
          <ChevronRight strokeWidth={1.5} aria-hidden="true" />
          Archived vendors ({archived})
        </Button>
      ) : null}
    </div>
  );
}
