import { useSearchParams } from 'react-router';
import type { CatalogueCategory } from '../api/catalogue.schema';

/**
 * S2 (Services redesign, user choice 2026-12-13): the open category lives in the URL
 * (`?category=<id>`), so it survives refresh and links. No category, or one that no longer
 * exists, shows the tile grid. Opening a category is a history step, so Back returns to the
 * grid; switching between categories from the icon strip replaces it.
 */
export function useSelectedCategory(categories: readonly CatalogueCategory[]) {
  const [params, setParams] = useSearchParams();
  const requested = params.get('category');
  const selected = categories.find((category) => category.id === requested);

  return {
    selected,
    open: (categoryId: string) => {
      setParams({ category: categoryId });
    },
    switchTo: (categoryId: string) => {
      setParams({ category: categoryId }, { replace: true });
    },
    close: () => {
      setParams({});
    },
  };
}
