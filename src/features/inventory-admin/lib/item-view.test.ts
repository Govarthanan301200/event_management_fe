import { describe, expect, it } from 'vitest';
import { canReorder, filterOf, isFiltered, readItemView, writeItemView } from './item-view';

describe('item list view in the URL', () => {
  it('reads every filter and the open panel', () => {
    const view = readItemView(
      new URLSearchParams('category=c1&q=%20crystal%20&visibility=hidden&item=new'),
    );
    expect(view).toEqual({ categoryId: 'c1', q: 'crystal', visibility: 'hidden', item: 'new' });
  });

  it('ignores an unknown visibility and writes back only what is set', () => {
    const view = readItemView(new URLSearchParams('visibility=everyone'));
    expect(view.visibility).toBeNull();
    expect(writeItemView(view).toString()).toBe('');
    expect(writeItemView({ ...view, categoryId: 'c1', q: 'ring' }).toString()).toBe(
      'category=c1&q=ring',
    );
  });
});

describe('canReorder (items keep an order within their category)', () => {
  const all = { categoryId: null, q: '', visibility: null };
  it('only while one whole category is listed', () => {
    expect(canReorder(all)).toBe(false);
    expect(canReorder({ ...all, categoryId: 'c1' })).toBe(true);
    expect(canReorder({ ...all, categoryId: 'c1', q: 'ring' })).toBe(false);
    expect(canReorder({ ...all, categoryId: 'c1', visibility: 'shown' })).toBe(false);
  });

  it('knows when the list is filtered', () => {
    expect(isFiltered(all)).toBe(false);
    expect(isFiltered(filterOf({ ...all, q: 'x', item: null }))).toBe(true);
  });
});
