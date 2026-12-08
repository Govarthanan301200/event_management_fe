import type { EventFunction } from '@/features/events';
import { venueOf } from './enquiry';

/**
 * What the planner has chosen or typed in the Enquire panel. `date` and `venue` are null while
 * they follow the chosen function (pre-filled); typing makes them the planner's own.
 */
export type EnquiryState = {
  quantity: string;
  eventId: string | null;
  functionId: string | null;
  date: string | null;
  venue: string | null;
  contactId: string | null;
};

export type EnquiryAction =
  | { type: 'quantity'; value: string }
  | { type: 'event'; eventId: string | null }
  | { type: 'function'; functionId: string | null }
  | { type: 'date'; value: string }
  | { type: 'venue'; value: string }
  | { type: 'contact'; contactId: string };

export const initialEnquiry: EnquiryState = {
  quantity: '1',
  eventId: null,
  functionId: null,
  date: null,
  venue: null,
  contactId: null,
};

/** Picking an event or a function pre-fills the date and venue again (spec §16). */
export function enquiryReducer(state: EnquiryState, action: EnquiryAction): EnquiryState {
  switch (action.type) {
    case 'quantity':
      return { ...state, quantity: action.value };
    case 'event':
      return { ...state, eventId: action.eventId, functionId: null, date: null, venue: null };
    case 'function':
      return { ...state, functionId: action.functionId, date: null, venue: null };
    case 'date':
      return { ...state, date: action.value };
    case 'venue':
      return { ...state, venue: action.value };
    case 'contact':
      return { ...state, contactId: action.contactId };
  }
}

export type ResolvedEnquiry = {
  /** The function the date and venue come from: the chosen one, or the event's only one. */
  fn: EventFunction | null;
  date: string;
  venue: string;
};

/**
 * The function picked (automatically when the event has only one; decision 2026-11-29), and the
 * date and venue it pre-fills unless the planner typed their own.
 */
export function resolveEnquiry(
  state: EnquiryState,
  functions: readonly EventFunction[] | undefined,
): ResolvedEnquiry {
  const list = state.eventId === null ? [] : (functions ?? []);
  const only = list.length === 1 ? list[0] : undefined;
  const fn = list.find((candidate) => candidate.id === state.functionId) ?? only ?? null;
  return {
    fn,
    date: state.date ?? fn?.date ?? '',
    venue: state.venue ?? (fn ? venueOf(fn) : ''),
  };
}
