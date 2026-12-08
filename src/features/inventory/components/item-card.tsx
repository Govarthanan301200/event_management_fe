import { Button } from '@/components/ui/button';
import type { InventoryItem } from '../api/inventory.schema';
import { indicativeRateLabel, specsLine } from '../lib/enquiry';
import { ItemPhoto } from './item-photo';

type ItemCardProps = { item: InventoryItem; onEnquire: (item: InventoryItem) => void };

/** S15 card (spec §16): photo, name, specs and unit, the indicative rate when set, and Enquire. */
export function ItemCard({ item, onEnquire }: ItemCardProps) {
  const rate = indicativeRateLabel(item.indicativeRate, item.unit);
  const specs = specsLine(item);
  return (
    <li className="flex flex-col overflow-hidden rounded-md border border-border bg-card">
      <ItemPhoto url={item.photos[0]?.url} className="border-b border-border" />
      <div className="flex flex-1 flex-col gap-1 p-3">
        <h3 className="line-clamp-2 text-body font-semibold" title={item.name}>
          {item.name}
        </h3>
        <p className="truncate text-caption text-muted-foreground" title={specs}>
          {specs}
        </p>
        {rate ? <p className="text-caption tabular-nums">{rate}</p> : null}
        <Button
          variant="outline"
          className="mt-auto h-10 w-full sm:h-9"
          aria-label={`Enquire about ${item.name}`}
          onClick={() => {
            onEnquire(item);
          }}
        >
          Enquire
        </Button>
      </div>
    </li>
  );
}
