import { useSearchParams } from 'react-router';
import type { DirectoryFilter } from '../api/vendors.api';

/**
 * Where S3 is (vendors redesign, user choice 2026-12-13): the category tiles, or one list.
 * `all` is every active vendor; `category` and `archived` are the other lists.
 */
export type DirectoryScope =
  | { kind: 'grid' }
  | { kind: 'all' }
  | { kind: 'category'; categoryId: string }
  | { kind: 'archived' };

/** A list to open from the tiles or the icon strip. */
export type ListTarget =
  { kind: 'all' } | { kind: 'category'; categoryId: string } | { kind: 'archived' };

const paramsFor = (target: ListTarget): Record<string, string> =>
  target.kind === 'category' ? { category: target.categoryId } : { view: target.kind };

/**
 * S3 state lives in the URL (`?category=&service=&q=`, `?view=all|archived`), so Back from a
 * profile returns to the same view and a view can be bookmarked. No list param = the tiles, where
 * a search looks through every active vendor. Search is ignored-case server-side.
 *
 * Opening a list from the tiles and going back to them are history steps (Back returns); switching
 * lists from the strip, picking a service and typing a search replace the entry.
 */
export function useDirectoryFilter() {
  const [params, setParams] = useSearchParams();
  const categoryId = params.get('category') ?? undefined;
  const serviceId = params.get('service') ?? undefined;
  const q = params.get('q') ?? '';
  const view = params.get('view');

  const scope: DirectoryScope =
    view === 'archived'
      ? { kind: 'archived' }
      : categoryId
        ? { kind: 'category', categoryId }
        : view === 'all'
          ? { kind: 'all' }
          : { kind: 'grid' };

  const filter: DirectoryFilter = {
    archived: scope.kind === 'archived',
    ...(scope.kind === 'category' ? { categoryId: scope.categoryId } : {}),
    ...(scope.kind === 'category' && serviceId ? { serviceId } : {}),
    ...(q.trim() ? { q: q.trim() } : {}),
  };

  const update = (change: Record<string, string | null>) => {
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        for (const [key, value] of Object.entries(change)) {
          if (value) next.set(key, value);
          else next.delete(key);
        }
        return next;
      },
      { replace: true },
    );
  };

  return {
    scope,
    serviceId: filter.serviceId,
    q,
    filter,
    /** The query string to come back to from a profile. */
    search: params.toString(),
    /** From the tiles: a new history entry, with no search or service carried over. */
    open: (target: ListTarget) => {
      setParams(paramsFor(target));
    },
    /** From the icon strip: replaces the entry. */
    switchTo: (target: ListTarget) => {
      setParams(paramsFor(target), { replace: true });
    },
    /** Back to the tiles. */
    close: () => {
      setParams({});
    },
    selectService: (id: string | null) => {
      update({ service: id });
    },
    setSearch: (text: string) => {
      update({ q: text });
    },
  };
}
