import { describe, expect, it } from 'vitest';
import type { EventFunction } from '@/features/events';
import { enquiryReducer, initialEnquiry, resolveEnquiry, type EnquiryState } from './enquiry-state';

const fn = (id: string, change: Partial<EventFunction> = {}): EventFunction => ({
  id,
  functionTypeId: 't',
  customName: null,
  name: id,
  functionTypeArchived: false,
  date: '2099-02-14',
  startTime: '18:30',
  endTime: null,
  venueName: 'Leela Palace',
  venueAddress: null,
  guestCount: 400,
  sortOrder: 0,
  ...change,
});

const sangeet = fn('Sangeet', { date: '2099-02-13', venueName: 'Taj Coromandel' });
const muhurtham = fn('Muhurtham', { date: '2099-02-14', venueName: 'Leela Palace' });

describe('Enquire pre-fill (spec §16 "fills the date and venue")', () => {
  it('starts at quantity 1 with nothing pre-filled', () => {
    expect(initialEnquiry.quantity).toBe('1');
    expect(resolveEnquiry(initialEnquiry, undefined)).toEqual({ fn: null, date: '', venue: '' });
  });

  it('picks an event’s only function automatically and fills its date and venue', () => {
    const state = enquiryReducer(initialEnquiry, { type: 'event', eventId: 'e1' });
    expect(resolveEnquiry(state, [muhurtham])).toEqual({
      fn: muhurtham,
      date: '2099-02-14',
      venue: 'Leela Palace',
    });
  });

  it('waits for a choice when the event has several functions', () => {
    let state = enquiryReducer(initialEnquiry, { type: 'event', eventId: 'e1' });
    expect(resolveEnquiry(state, [sangeet, muhurtham]).fn).toBeNull();
    state = enquiryReducer(state, { type: 'function', functionId: 'Sangeet' });
    expect(resolveEnquiry(state, [sangeet, muhurtham])).toEqual({
      fn: sangeet,
      date: '2099-02-13',
      venue: 'Taj Coromandel',
    });
  });

  it('keeps what the planner typed until they pick another function or event', () => {
    let state = enquiryReducer(initialEnquiry, { type: 'event', eventId: 'e1' });
    state = enquiryReducer(state, { type: 'function', functionId: 'Sangeet' });
    state = enquiryReducer(state, { type: 'date', value: '2099-02-12' });
    state = enquiryReducer(state, { type: 'venue', value: 'Lawn B' });
    expect(resolveEnquiry(state, [sangeet, muhurtham])).toMatchObject({
      date: '2099-02-12',
      venue: 'Lawn B',
    });

    state = enquiryReducer(state, { type: 'function', functionId: 'Muhurtham' });
    expect(resolveEnquiry(state, [sangeet, muhurtham])).toMatchObject({
      date: '2099-02-14',
      venue: 'Leela Palace',
    });

    state = enquiryReducer(state, { type: 'event', eventId: null });
    expect(resolveEnquiry(state, [sangeet, muhurtham])).toEqual({ fn: null, date: '', venue: '' });
  });

  it('lets the planner clear a pre-filled venue', () => {
    let state: EnquiryState = enquiryReducer(initialEnquiry, { type: 'event', eventId: 'e1' });
    state = enquiryReducer(state, { type: 'venue', value: '' });
    expect(resolveEnquiry(state, [muhurtham]).venue).toBe('');
  });

  it('keeps the quantity and contact when the event changes', () => {
    let state = enquiryReducer(initialEnquiry, { type: 'quantity', value: '6' });
    state = enquiryReducer(state, { type: 'contact', contactId: 'c2' });
    state = enquiryReducer(state, { type: 'event', eventId: 'e2' });
    expect(state).toMatchObject({ quantity: '6', contactId: 'c2', eventId: 'e2' });
  });
});
