import type { CatalogueCategory } from '../api/catalogue.schema';

export type CategoryMatch = {
  category: CatalogueCategory;
  /** Active services whose names contain the query (empty when only the category name matched). */
  services: string[];
};

/**
 * S2 tile search: a category shows when its name or one of its active services' names contains
 * the query, ignoring case. An empty query matches nothing (the grid shows everything instead).
 */
export function searchCategories(
  categories: readonly CatalogueCategory[],
  query: string,
): CategoryMatch[] {
  const needle = query.trim().toLowerCase();
  if (needle === '') return [];
  return categories.flatMap((category) => {
    const services = category.services
      .filter((service) => !service.archivedAt && service.name.toLowerCase().includes(needle))
      .map((service) => service.name);
    const named = category.name.toLowerCase().includes(needle);
    return named || services.length > 0 ? [{ category, services }] : [];
  });
}

/** "Drone Coverage, Live Streaming +2" for a tile's match line. */
export function matchSummary(services: readonly string[], shown = 2): string {
  const head = services.slice(0, shown).join(', ');
  return services.length > shown ? `${head} +${services.length - shown}` : head;
}

/** "8 services · 1 hidden": active services, and how many of them the client form hides. */
export function serviceCountLabel(category: CatalogueCategory): string {
  const active = category.services.filter((service) => !service.archivedAt);
  const hidden = active.filter((service) => !service.showOnClientForm).length;
  const count = active.length === 1 ? '1 service' : `${active.length} services`;
  return hidden > 0 ? `${count} · ${hidden} hidden` : count;
}
