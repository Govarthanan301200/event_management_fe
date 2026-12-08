import type { ItemFilter } from '../api/inventory-admin.api';

/** S16 items list state, all in the URL: `?category=&q=&visibility=&item=`. */
export type ItemView = ItemFilter & {
  /** The open edit panel: an item id, `new`, or none. */
  item: string | null;
};

export function readItemView(params: URLSearchParams): ItemView {
  const visibility = params.get('visibility');
  return {
    categoryId: params.get('category'),
    q: params.get('q')?.trim() ?? '',
    visibility: visibility === 'shown' || visibility === 'hidden' ? visibility : null,
    item: params.get('item'),
  };
}

/** The params for a view, leaving out anything empty so URLs stay short. */
export function writeItemView(view: ItemView): URLSearchParams {
  const params = new URLSearchParams();
  if (view.categoryId) params.set('category', view.categoryId);
  if (view.q) params.set('q', view.q);
  if (view.visibility) params.set('visibility', view.visibility);
  if (view.item) params.set('item', view.item);
  return params;
}

export function filterOf(view: ItemView): ItemFilter {
  return { categoryId: view.categoryId, q: view.q, visibility: view.visibility };
}

/**
 * Items keep an order within their category, so the order can only be changed while the list
 * shows one whole category: one category chosen, no search, no visibility filter.
 */
export function canReorder(filter: ItemFilter): boolean {
  return filter.categoryId !== null && filter.q === '' && filter.visibility === null;
}

export function isFiltered(filter: ItemFilter): boolean {
  return filter.categoryId !== null || filter.q !== '' || filter.visibility !== null;
}
