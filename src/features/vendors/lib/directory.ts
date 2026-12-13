import type { Catalogue } from '@/features/catalogue';
import type { VendorFacets, VendorSummary } from '../api/vendors.schema';

export type CountedItem = { id: string; name: string; count: number };

/** One S3 category tile (vendors redesign, user choice 2026-12-13). */
export type CategoryTileData = CountedItem & {
  icon: string;
  /** Up to 3 of its vendors, by name, for the initials on the tile. */
  sample: { id: string; name: string }[];
  /** Its most-offered services (most vendors first, then catalogue order), at most 2. */
  topServices: string[];
  /** Services with vendors beyond `topServices`. */
  moreServices: number;
};

const TOP_SERVICES = 2;

/**
 * S3 tiles: active categories in catalogue order, with vendor counts (0 included) and the
 * services most of their vendors offer. All counts come from the server's facets (core rule 2).
 */
export function categoryTiles(catalogue: Catalogue, facets: VendorFacets): CategoryTileData[] {
  const byCategory = new Map(facets.categories.map((entry) => [entry.categoryId, entry]));
  const serviceCounts = new Map(facets.services.map((entry) => [entry.serviceId, entry.count]));
  return catalogue.categories
    .filter((category) => !category.archivedAt)
    .map((category) => {
      const offered = category.services
        .filter((service) => !service.archivedAt)
        .map((service) => ({ name: service.name, count: serviceCounts.get(service.id) ?? 0 }))
        .filter((service) => service.count > 0)
        // A stable sort keeps catalogue order between equal counts.
        .sort((a, b) => b.count - a.count);
      const facet = byCategory.get(category.id);
      return {
        id: category.id,
        name: category.name,
        icon: category.icon,
        count: facet?.count ?? 0,
        sample: facet?.sample ?? [],
        topServices: offered.slice(0, TOP_SERVICES).map((service) => service.name),
        moreServices: Math.max(0, offered.length - TOP_SERVICES),
      };
    });
}

/** "DJ / VDJ, Singers / Performers +3 more" for a tile; empty when nobody offers anything yet. */
export function topServicesLabel(tile: Pick<CategoryTileData, 'topServices' | 'moreServices'>) {
  const names = tile.topServices.join(', ');
  return tile.moreServices > 0 ? `${names} +${tile.moreServices} more` : names;
}

/** Up to two initials from a vendor's name: "Sruthi Laya Events" → "SL", "beat" → "B". */
export function initials(name: string): string {
  return name
    .split(/[\s\-–—&/.,]+/)
    .filter((word) => /\p{L}|\p{N}/u.test(word))
    .slice(0, 2)
    .map((word) => (/[\p{L}\p{N}]/u.exec(word)?.[0] ?? '').toLocaleUpperCase('en-IN'))
    .join('');
}

/** "1 vendor" / "12 vendors". */
export function vendorCount(count: number): string {
  return count === 1 ? '1 vendor' : `${count} vendors`;
}

/**
 * S3 service chips for one category: active services that have vendors, in catalogue order.
 * The selected service always shows, so the planner can see and clear the filter.
 */
export function serviceChips(
  catalogue: Catalogue,
  facets: VendorFacets,
  categoryId: string,
  selectedServiceId?: string,
): CountedItem[] {
  const category = catalogue.categories.find((entry) => entry.id === categoryId);
  if (!category) return [];
  const counts = new Map(facets.services.map((entry) => [entry.serviceId, entry.count]));
  return category.services
    .filter((service) => !service.archivedAt)
    .map((service) => ({ id: service.id, name: service.name, count: counts.get(service.id) ?? 0 }))
    .filter((chip) => chip.count > 0 || chip.id === selectedServiceId);
}

/** Card tags: services in the category being browsed first, then the rest (each in catalogue order). */
export function orderedTags(
  services: VendorSummary['services'],
  categoryId?: string,
): VendorSummary['services'] {
  if (!categoryId) return [...services];
  return [
    ...services.filter((service) => service.categoryId === categoryId),
    ...services.filter((service) => service.categoryId !== categoryId),
  ];
}

export { telHref, whatsAppHref } from '@/lib/phone';
