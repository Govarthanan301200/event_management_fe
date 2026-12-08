import { formatFullDay, formatINR } from '@/lib/format';
import type { InventoryContact, InventoryItem, InventoryUnit } from '../api/inventory.schema';

/** Spec §16 units, as words. */
export const UNIT_LABELS: Record<InventoryUnit, string> = {
  piece: 'piece',
  set: 'set',
  sq_ft: 'sq ft',
  running_ft: 'running ft',
};

/** The quantity field's unit word: "6 pieces", "2 sets", "400 sq ft". */
export const UNIT_PLURALS: Record<InventoryUnit, string> = {
  piece: 'pieces',
  set: 'sets',
  sq_ft: 'sq ft',
  running_ft: 'running ft',
};

/** The card's second line: "Ø 4 ft · piece", or just the unit. */
export function specsLine(item: Pick<InventoryItem, 'specs' | 'unit'>): string {
  return [item.specs?.trim(), UNIT_LABELS[item.unit]].filter(Boolean).join(' · ');
}

/** "₹1,200 / piece · indicative" (decision 2026-11-29), or null with no rate. */
export function indicativeRateLabel(rate: number | null, unit: InventoryUnit): string | null {
  return rate === null ? null : `${formatINR(rate)} / ${UNIT_LABELS[unit]} · indicative`;
}

/** Quantities are whole numbers from 1 (decision 2026-11-29). */
export const MAX_QUANTITY = 100_000;

/** The typed quantity as a whole number from 1, or null when it isn't one. */
export function parseQuantity(text: string): number | null {
  const trimmed = text.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  const quantity = Number(trimmed);
  return quantity >= 1 && quantity <= MAX_QUANTITY ? quantity : null;
}

/**
 * "× 6" for pieces; other units carry their word: "× 2 sets", "× 1 set", "× 400 sq ft",
 * "× 120 running ft" (decision 2026-11-29).
 */
export function quantityPhrase(quantity: number, unit: InventoryUnit): string {
  const amount = quantity.toLocaleString('en-IN');
  switch (unit) {
    case 'piece':
      return `× ${amount}`;
    case 'set':
      return `× ${amount} ${quantity === 1 ? 'set' : 'sets'}`;
    case 'sq_ft':
    case 'running_ft':
      return `× ${amount} ${UNIT_LABELS[unit]}`;
  }
}

export type EnquiryParts = {
  itemName: string;
  quantity: number;
  unit: InventoryUnit;
  /** "YYYY-MM-DD", or empty. */
  date: string;
  venue: string;
  plannerName: string;
  companyName: string;
};

/**
 * Spec §16: "Is {item} × {qty} available on {date} for {venue}?", then the sign-off
 * "— {planner}, {company}" on its own line (decision 2026-11-29). Empty parts are dropped, so
 * an enquiry with no event reads "Is Crystal chandelier × 6 available?".
 */
export function buildEnquiryMessage(parts: EnquiryParts): string {
  const date = parts.date.trim();
  const venue = parts.venue.trim();
  const question = [
    `Is ${parts.itemName.trim()} ${quantityPhrase(parts.quantity, parts.unit)} available`,
    date ? `on ${formatFullDay(date)}` : null,
    venue ? `for ${venue}` : null,
  ]
    .filter(Boolean)
    .join(' ');
  const signOff = [parts.plannerName.trim(), parts.companyName.trim()].filter(Boolean).join(', ');
  return signOff ? `${question}?\n— ${signOff}` : `${question}?`;
}

/**
 * Who Enquire calls or messages: the one the planner picked while it still exists, else the
 * first in the admin's order, else nobody (decision 2026-11-29).
 */
export function pickContact(
  contacts: readonly InventoryContact[],
  chosenId: string | null,
): InventoryContact | null {
  return contacts.find((contact) => contact.id === chosenId) ?? contacts[0] ?? null;
}

/** Trimmed text, or null when there is none (so `??` can fall back). */
function filled(text: string | null): string | null {
  const trimmed = text?.trim() ?? '';
  return trimmed === '' ? null : trimmed;
}

/** The WhatsApp number falls back to the phone (decision 2026-11-29). */
export function whatsAppNumberOf(contact: InventoryContact): string {
  return filled(contact.whatsappNumber) ?? contact.phone;
}

/** A function's venue for the enquiry: its name, else its address (decision 2026-11-29). */
export function venueOf(fn: { venueName: string | null; venueAddress: string | null }): string {
  return filled(fn.venueName) ?? filled(fn.venueAddress) ?? '';
}
