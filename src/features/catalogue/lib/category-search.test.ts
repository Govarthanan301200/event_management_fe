import { describe, expect, it } from 'vitest';
import type { CatalogueCategory, Service } from '../api/catalogue.schema';
import { matchSummary, searchCategories, serviceCountLabel } from './category-search';

const service = (name: string, extra: Partial<Service> = {}): Service => ({
  id: name,
  categoryId: 'c',
  name,
  description: null,
  showOnClientForm: true,
  hasRooms: false,
  parametersOverride: null,
  effectiveParameters: ['pax'],
  sortOrder: 0,
  archivedAt: null,
  ...extra,
});

const category = (name: string, services: Service[]): CatalogueCategory => ({
  id: name,
  name,
  sortOrder: 0,
  parameters: ['pax'],
  paxPrefill: false,
  sizeLabels: [],
  icon: 'general',
  archivedAt: null,
  services,
});

const photo = category('Photography and Videography', [
  service('Candid Photography'),
  service('Drone Coverage'),
  service('Drone Hyperlapse', { archivedAt: new Date('2026-11-20') }),
]);
const decor = category('Decor', [service('Stage Decor'), service('Photobooth Backdrop')]);

describe('searchCategories', () => {
  it('matches service names, ignoring case and archived services', () => {
    expect(searchCategories([photo, decor], '  DRONE ')).toEqual([
      { category: photo, services: ['Drone Coverage'] },
    ]);
  });

  it('matches a category by its own name, and lists services that match too', () => {
    expect(searchCategories([photo, decor], 'photo')).toEqual([
      { category: photo, services: ['Candid Photography'] },
      { category: decor, services: ['Photobooth Backdrop'] },
    ]);
  });

  it('returns nothing for a blank query or no match', () => {
    expect(searchCategories([photo, decor], '   ')).toEqual([]);
    expect(searchCategories([photo, decor], 'nadaswaram')).toEqual([]);
  });
});

describe('matchSummary', () => {
  it('names up to two services, then counts the rest', () => {
    expect(matchSummary(['A'])).toBe('A');
    expect(matchSummary(['A', 'B', 'C', 'D'])).toBe('A, B +2');
  });
});

describe('serviceCountLabel', () => {
  it('counts active services and names the hidden ones', () => {
    expect(serviceCountLabel(photo)).toBe('2 services');
    const legal = category('Legal', [
      service('Lawyer'),
      service('Police NOC', { showOnClientForm: false }),
    ]);
    expect(serviceCountLabel(legal)).toBe('2 services · 1 hidden');
    expect(serviceCountLabel(category('Cake', [service('Wedding Cake')]))).toBe('1 service');
  });
});
