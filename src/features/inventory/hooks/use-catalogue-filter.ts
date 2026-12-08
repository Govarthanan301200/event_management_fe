import { useSearchParams } from 'react-router';
import type { CatalogueFilter } from '../api/inventory.api';

/** S15 filters live in the URL (`?category=&q=`), like S3 and S16, so Back and bookmarks keep the view. */
export function useCatalogueFilter() {
  const [params, setParams] = useSearchParams();
  const categoryId = params.get('category') ?? undefined;
  const q = params.get('q') ?? '';

  const filter: CatalogueFilter = {
    ...(categoryId ? { categoryId } : {}),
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
    categoryId,
    q,
    filter,
    selectCategory: (id: string | null) => {
      update({ category: id });
    },
    setSearch: (text: string) => {
      update({ q: text });
    },
  };
}
