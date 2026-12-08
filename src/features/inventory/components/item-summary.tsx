import type { InventoryItem } from '../api/inventory.schema';
import { indicativeRateLabel, specsLine } from '../lib/enquiry';

type ItemSummaryProps = { item: InventoryItem };

/** The item in the Enquire panel: every photo (swipe or scroll), specs, rate and description. */
export function ItemSummary({ item }: ItemSummaryProps) {
  const rate = indicativeRateLabel(item.indicativeRate, item.unit);
  const total = item.photos.length;
  return (
    <section aria-label="About this item" className="flex flex-col gap-3">
      {total > 0 ? (
        <ul
          aria-label="Photos"
          className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-2 overflow-x-auto px-4 sm:-mx-6 sm:scroll-px-6 sm:px-6"
        >
          {item.photos.map((photo, index) => (
            <li
              key={photo.url}
              className={total === 1 ? 'w-full shrink-0' : 'w-4/5 shrink-0 snap-start'}
            >
              <img
                src={photo.url}
                alt={`${item.name}, ${String(index + 1)} of ${String(total)}`}
                loading={index === 0 ? 'eager' : 'lazy'}
                className="aspect-4/3 w-full rounded-md border border-border bg-muted object-cover"
              />
            </li>
          ))}
        </ul>
      ) : null}
      <dl className="flex flex-col gap-1">
        <div className="flex flex-wrap gap-x-2 text-body">
          <dt className="sr-only">Size and unit</dt>
          <dd>{specsLine(item)}</dd>
        </div>
        {rate ? (
          <div className="text-body tabular-nums">
            <dt className="sr-only">Indicative rate</dt>
            <dd>{rate}</dd>
          </div>
        ) : null}
        <div className="text-caption text-muted-foreground">
          <dt className="sr-only">Category</dt>
          <dd>{item.categoryName}</dd>
        </div>
      </dl>
      {item.description ? (
        <p className="text-body whitespace-pre-line text-muted-foreground">{item.description}</p>
      ) : null}
    </section>
  );
}
