import { describe, expect, it } from 'vitest';
import type { EventSummary } from '../api/events.schema';
import { openEventsSoonestFirst } from './open-events';

const event = (id: string, change: Partial<EventSummary>): EventSummary => ({
  id,
  name: id,
  clientName: 'Priya',
  status: 'planning',
  formSubmittedAt: null,
  createdAt: new Date('2099-01-01T00:00:00Z'),
  firstFunctionDate: null,
  lastFunctionDate: null,
  functionCount: 0,
  ...change,
});

describe('openEventsSoonestFirst (inventory enquiry, decision 2026-11-29)', () => {
  it('keeps Created, Requested and Planning events and drops Completed and Cancelled', () => {
    const ids = openEventsSoonestFirst([
      event('created', { status: 'created' }),
      event('requested', { status: 'requested' }),
      event('planning', { status: 'planning' }),
      event('completed', { status: 'completed' }),
      event('cancelled', { status: 'cancelled' }),
    ]).map((e) => e.id);
    expect(ids.sort()).toEqual(['created', 'planning', 'requested']);
  });

  it('orders by first function date, soonest first, then undated events newest first', () => {
    const ids = openEventsSoonestFirst([
      event('undated-old', { createdAt: new Date('2099-01-01T00:00:00Z') }),
      event('march', { firstFunctionDate: '2099-03-02', functionCount: 1 }),
      event('undated-new', { createdAt: new Date('2099-01-05T00:00:00Z') }),
      event('february', { firstFunctionDate: '2099-02-14', functionCount: 3 }),
    ]).map((e) => e.id);
    expect(ids).toEqual(['february', 'march', 'undated-new', 'undated-old']);
  });

  it('returns an empty list when nothing is open', () => {
    expect(openEventsSoonestFirst([event('done', { status: 'completed' })])).toEqual([]);
  });
});
