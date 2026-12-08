import { describe, expect, it } from 'vitest';
import type { InventoryContact } from '../api/inventory.schema';
import {
  buildEnquiryMessage,
  indicativeRateLabel,
  parseQuantity,
  pickContact,
  quantityPhrase,
  specsLine,
  venueOf,
  whatsAppNumberOf,
  type EnquiryParts,
} from './enquiry';

const parts: EnquiryParts = {
  itemName: 'Crystal chandelier',
  quantity: 6,
  unit: 'piece',
  date: '2099-02-14',
  venue: 'Leela Palace',
  plannerName: 'Meera',
  companyName: 'Shubh Weddings',
};

describe('buildEnquiryMessage (spec §16, decision 2026-11-29)', () => {
  it('asks the spec question with the date (always with its year) and venue, then signs off', () => {
    expect(buildEnquiryMessage(parts)).toBe(
      'Is Crystal chandelier × 6 available on 14 Feb 2099 for Leela Palace?\n— Meera, Shubh Weddings',
    );
  });

  it('adds the unit word except for pieces', () => {
    expect(buildEnquiryMessage({ ...parts, unit: 'set', quantity: 2 })).toMatch(
      /^Is Crystal chandelier × 2 sets available/,
    );
    expect(buildEnquiryMessage({ ...parts, unit: 'sq_ft', quantity: 400 })).toMatch(/× 400 sq ft /);
  });

  it('drops the parts that are empty', () => {
    expect(buildEnquiryMessage({ ...parts, date: '' })).toBe(
      'Is Crystal chandelier × 6 available for Leela Palace?\n— Meera, Shubh Weddings',
    );
    expect(buildEnquiryMessage({ ...parts, venue: '  ' })).toBe(
      'Is Crystal chandelier × 6 available on 14 Feb 2099?\n— Meera, Shubh Weddings',
    );
    expect(buildEnquiryMessage({ ...parts, date: '', venue: '' })).toBe(
      'Is Crystal chandelier × 6 available?\n— Meera, Shubh Weddings',
    );
  });

  it('signs off with whichever names it has, or not at all', () => {
    expect(buildEnquiryMessage({ ...parts, plannerName: '' })).toMatch(/\n— Shubh Weddings$/);
    expect(buildEnquiryMessage({ ...parts, companyName: '' })).toMatch(/\n— Meera$/);
    expect(buildEnquiryMessage({ ...parts, plannerName: '', companyName: '' })).toBe(
      'Is Crystal chandelier × 6 available on 14 Feb 2099 for Leela Palace?',
    );
  });

  it('groups large quantities the Indian way', () => {
    expect(buildEnquiryMessage({ ...parts, unit: 'sq_ft', quantity: 12000 })).toMatch(
      /× 12,000 sq ft/,
    );
  });
});

describe('quantityPhrase', () => {
  it('names every unit but the piece, singular for one set', () => {
    expect(quantityPhrase(6, 'piece')).toBe('× 6');
    expect(quantityPhrase(1, 'set')).toBe('× 1 set');
    expect(quantityPhrase(3, 'set')).toBe('× 3 sets');
    expect(quantityPhrase(400, 'sq_ft')).toBe('× 400 sq ft');
    expect(quantityPhrase(120, 'running_ft')).toBe('× 120 running ft');
  });
});

describe('parseQuantity', () => {
  it('takes whole numbers from 1', () => {
    expect(parseQuantity('6')).toBe(6);
    expect(parseQuantity(' 12 ')).toBe(12);
    expect(parseQuantity('100000')).toBe(100000);
  });

  it('refuses empty, zero, decimals, negatives and anything huge', () => {
    for (const text of ['', '0', '1.5', '-2', 'six', '100001', '1e3']) {
      expect(parseQuantity(text)).toBeNull();
    }
  });
});

describe('pickContact (decision 2026-11-29)', () => {
  const chennai: InventoryContact = {
    id: 'c1',
    label: 'Chennai desk',
    phone: '98400 12345',
    whatsappNumber: null,
  };
  const madurai: InventoryContact = {
    id: 'c2',
    label: 'Madurai desk',
    phone: '98400 67890',
    whatsappNumber: '+91 90000 11111',
  };

  it('uses the first contact unless another is picked', () => {
    expect(pickContact([chennai, madurai], null)).toBe(chennai);
    expect(pickContact([chennai, madurai], 'c2')).toBe(madurai);
  });

  it('falls back to the first when the picked contact is gone, and to nobody with none', () => {
    expect(pickContact([chennai], 'c2')).toBe(chennai);
    expect(pickContact([], null)).toBeNull();
  });

  it('messages the WhatsApp number, falling back to the phone', () => {
    expect(whatsAppNumberOf(madurai)).toBe('+91 90000 11111');
    expect(whatsAppNumberOf(chennai)).toBe('98400 12345');
    expect(whatsAppNumberOf({ ...madurai, whatsappNumber: '  ' })).toBe('98400 67890');
  });
});

describe('card labels', () => {
  it('shows specs and unit, or the unit alone', () => {
    expect(specsLine({ specs: 'Ø 4 ft', unit: 'piece' })).toBe('Ø 4 ft · piece');
    expect(specsLine({ specs: null, unit: 'running_ft' })).toBe('running ft');
  });

  it('labels the rate as indicative, per unit, or nothing without one', () => {
    expect(indicativeRateLabel(1200, 'piece')).toBe('₹1,200 / piece · indicative');
    expect(indicativeRateLabel(150000, 'set')).toBe('₹1,50,000 / set · indicative');
    expect(indicativeRateLabel(null, 'piece')).toBeNull();
  });

  it('takes the venue name, else the address', () => {
    expect(venueOf({ venueName: 'Leela Palace', venueAddress: 'MRC Nagar' })).toBe('Leela Palace');
    expect(venueOf({ venueName: null, venueAddress: '12 Beach Road, Chennai' })).toBe(
      '12 Beach Road, Chennai',
    );
    expect(venueOf({ venueName: null, venueAddress: null })).toBe('');
  });
});
