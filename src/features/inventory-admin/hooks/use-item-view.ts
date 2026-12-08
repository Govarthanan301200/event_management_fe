import { useSearchParams } from 'react-router';
import { filterOf, readItemView, writeItemView, type ItemView } from '../lib/item-view';

/** S16 items list state in the URL (filters and the open edit panel), so it can be linked. */
export function useItemView() {
  const [params, setParams] = useSearchParams();
  const view = readItemView(params);
  const update = (change: Partial<ItemView>, replace = true) => {
    setParams(writeItemView({ ...view, ...change }), { replace });
  };
  return {
    view,
    filter: filterOf(view),
    setCategory: (categoryId: string | null) => {
      update({ categoryId });
    },
    setSearch: (q: string) => {
      update({ q });
    },
    setVisibility: (visibility: ItemView['visibility']) => {
      update({ visibility });
    },
    clearFilters: () => {
      update({ categoryId: null, q: '', visibility: null });
    },
    /** Opening the panel is a history step, so Back closes it. */
    openItem: (item: string) => {
      update({ item }, false);
    },
    closeItem: () => {
      update({ item: null });
    },
    /** A new item, once saved, becomes that item's panel in place (no extra history step). */
    replaceItem: (item: string) => {
      update({ item });
    },
  };
}
