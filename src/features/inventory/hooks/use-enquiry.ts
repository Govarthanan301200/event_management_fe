import { useQuery } from '@tanstack/react-query';
import { useReducer } from 'react';
import { eventDetailOptions, openEventsOptions } from '@/features/events';
import { telHref, whatsAppHref } from '@/lib/phone';
import type { InventoryItem, InventoryShell } from '../api/inventory.schema';
import { buildEnquiryMessage, parseQuantity, pickContact, whatsAppNumberOf } from '../lib/enquiry';
import { enquiryReducer, initialEnquiry, resolveEnquiry } from '../lib/enquiry-state';

/**
 * The Enquire panel (spec §16 S15): what the planner picked, the event's functions, and the
 * message, call and WhatsApp links they make. Nothing is stored about the enquiry (spec §16 step 4).
 * A reducer rather than a form library: nothing is submitted; every change re-composes a link.
 */
export function useEnquiry(item: InventoryItem, shell: InventoryShell) {
  const [state, dispatch] = useReducer(enquiryReducer, initialEnquiry);
  const events = useQuery(openEventsOptions());
  const event = useQuery({
    ...eventDetailOptions(state.eventId ?? ''),
    enabled: state.eventId !== null,
  });
  const functions = state.eventId === null ? undefined : event.data?.functions;
  const resolved = resolveEnquiry(state, functions);

  const quantity = parseQuantity(state.quantity);
  const contact = pickContact(shell.contacts, state.contactId);
  const message =
    quantity === null
      ? null
      : buildEnquiryMessage({
          itemName: item.name,
          quantity,
          unit: item.unit,
          date: resolved.date,
          venue: resolved.venue,
          plannerName: shell.sender.plannerName,
          companyName: shell.sender.companyName,
        });

  return {
    state,
    dispatch,
    events,
    /** The chosen event's detail: loading, failed, or its functions. */
    event,
    functions,
    resolved,
    quantity,
    contact,
    message,
    callHref: contact ? telHref(contact.phone) : null,
    whatsAppHref:
      contact && message !== null ? whatsAppHref(whatsAppNumberOf(contact), message) : null,
  };
}

export type Enquiry = ReturnType<typeof useEnquiry>;
