import { describe, expect, it } from 'vitest';
import { groupRequestedServices, startsOpen, type RequestedService } from './requested-groups';

const request = (serviceName: string, categoryName: string, planned = false): RequestedService => ({
  serviceId: `s-${serviceName}`,
  serviceName,
  categoryName,
  clientNote: null,
  planned,
});

describe('groupRequestedServices (S6, like the client form)', () => {
  it('groups by category in the order the API returns (catalogue order), counting planned', () => {
    const groups = groupRequestedServices([
      request('Venue Booking', 'Venue and Accommodation', true),
      request('Accommodation', 'Venue and Accommodation'),
      request('Candid Photography', 'Photography and Videography', true),
      request('Traditional Photography', 'Photography and Videography', true),
      request('Hospitality Desk', 'Hospitality, Logistics and Event Management'),
    ]);
    expect(
      groups.map((group) => [group.categoryName, group.services.length, group.plannedCount]),
    ).toEqual([
      ['Venue and Accommodation', 2, 1],
      ['Photography and Videography', 2, 2],
      ['Hospitality, Logistics and Event Management', 1, 0],
    ]);
    expect(groups[0]?.services.map((service) => service.serviceName)).toEqual([
      'Venue Booking',
      'Accommodation',
    ]);
  });

  it('gives no groups for no requests', () => {
    expect(groupRequestedServices([])).toEqual([]);
  });
});

describe('startsOpen', () => {
  it('opens a category with anything still to plan, and closes a fully planned one', () => {
    const [mixed, done] = groupRequestedServices([
      request('Venue Booking', 'Venue', true),
      request('Accommodation', 'Venue'),
      request('Candid', 'Photo', true),
    ]);
    expect(mixed && startsOpen(mixed)).toBe(true);
    expect(done && startsOpen(done)).toBe(false);
  });
});
