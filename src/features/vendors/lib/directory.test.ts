import { describe, expect, it } from 'vitest';
import type { Catalogue } from '@/features/catalogue';
import type { VendorFacets } from '../api/vendors.schema';
import { categoryTiles, initials, topServicesLabel, vendorCount } from './directory';

const service = (id: string, name: string, archived = false) => ({
  id,
  name,
  description: null,
  showOnClientForm: true,
  hasRooms: false,
  parametersOverride: null,
  effectiveParameters: [],
  sortOrder: 0,
  archivedAt: archived ? new Date('2026-11-20') : null,
});
const category = (
  id: string,
  name: string,
  services: ReturnType<typeof service>[],
  archived = false,
) => ({
  id,
  name,
  sortOrder: 0,
  parameters: [],
  paxPrefill: false,
  sizeLabels: [],
  icon: 'music',
  archivedAt: archived ? new Date('2026-11-20') : null,
  services: services.map((entry) => ({ ...entry, categoryId: id })),
});

const catalogue: Catalogue = {
  canReset: false,
  categories: [
    category('c-ent', 'Entertainment', [
      service('s-dj', 'DJ / VDJ'),
      service('s-sing', 'Singers / Performers'),
      service('s-emcee', 'Emcee / Host'),
      service('s-nada', 'Nadaswaram'),
      service('s-old', 'Old Band', true),
    ]),
    category('c-legal', 'Legal and Compliance', [service('s-law', 'Lawyer')]),
    category('c-gone', 'Gone', [service('s-x', 'X')], true),
  ],
};

const facets: VendorFacets = {
  total: 5,
  archived: 0,
  categories: [
    {
      categoryId: 'c-ent',
      count: 5,
      sample: [
        { id: 'v1', name: 'Beat Republic' },
        { id: 'v2', name: 'Madras Melody Trio' },
        { id: 'v3', name: 'Sruthi Laya Events' },
      ],
    },
  ],
  services: [
    { serviceId: 's-dj', count: 1 },
    { serviceId: 's-sing', count: 3 },
    { serviceId: 's-emcee', count: 1 },
    { serviceId: 's-nada', count: 1 },
    { serviceId: 's-old', count: 9 },
  ],
};

describe('categoryTiles', () => {
  it('keeps active categories in order, with counts, samples and the most-offered services', () => {
    const tiles = categoryTiles(catalogue, facets);
    expect(tiles.map((tile) => tile.id)).toEqual(['c-ent', 'c-legal']);
    const [ent, legal] = tiles;
    expect(ent).toMatchObject({ count: 5, icon: 'music', moreServices: 2 });
    // Most vendors first; equal counts keep catalogue order; archived services never count.
    expect(ent?.topServices).toEqual(['Singers / Performers', 'DJ / VDJ']);
    expect(ent?.sample.map((vendor) => vendor.id)).toEqual(['v1', 'v2', 'v3']);
    expect(legal).toMatchObject({ count: 0, sample: [], topServices: [], moreServices: 0 });
  });
});

describe('topServicesLabel', () => {
  it('names up to two services and counts the rest', () => {
    expect(topServicesLabel({ topServices: ['A', 'B'], moreServices: 3 })).toBe('A, B +3 more');
    expect(topServicesLabel({ topServices: ['A'], moreServices: 0 })).toBe('A');
    expect(topServicesLabel({ topServices: [], moreServices: 0 })).toBe('');
  });
});

describe('initials', () => {
  it('takes the first letter of the first two words', () => {
    expect(initials('Sruthi Laya Events')).toBe('SL');
    expect(initials('beat')).toBe('B');
    expect(initials('Sugar & Spice Cakes')).toBe('SS');
    expect(initials('Adv. Kavitha Raman')).toBe('AK');
    expect(initials('  ')).toBe('');
  });
});

describe('vendorCount', () => {
  it('says 1 vendor or N vendors', () => {
    expect(vendorCount(1)).toBe('1 vendor');
    expect(vendorCount(0)).toBe('0 vendors');
    expect(vendorCount(12)).toBe('12 vendors');
  });
});
