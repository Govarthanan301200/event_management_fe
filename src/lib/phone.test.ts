import { describe, expect, it } from 'vitest';
import { optionalPhoneField, phoneField, telHref, whatsAppHref } from './phone';

describe('phone links', () => {
  it('dials + and digits only', () => {
    expect(telHref('+91 98400 12345')).toBe('tel:+919840012345');
  });

  it('opens WhatsApp in international digits, a 10-digit number taken as +91', () => {
    expect(whatsAppHref('98400 12345')).toBe('https://wa.me/919840012345');
    expect(whatsAppHref('+91 98400-12345')).toBe('https://wa.me/919840012345');
    expect(whatsAppHref('044 2345 6789')).toBe('https://wa.me/4423456789');
  });

  it('pre-fills an encoded message', () => {
    expect(whatsAppHref('9840012345', 'Is Crystal chandelier × 6 available?')).toBe(
      `https://wa.me/919840012345?text=${encodeURIComponent('Is Crystal chandelier × 6 available?')}`,
    );
  });
});

describe('phone fields (same limits as the server)', () => {
  it('needs 8 to 15 digits with an optional leading +', () => {
    expect(phoneField.safeParse('+91 98400 12345').success).toBe(true);
    expect(phoneField.safeParse('call me').success).toBe(false);
    expect(phoneField.safeParse('1234').success).toBe(false);
    expect(phoneField.safeParse('').success).toBe(false);
  });

  it('allows an empty optional number', () => {
    expect(optionalPhoneField.safeParse('').success).toBe(true);
    expect(optionalPhoneField.safeParse('12').success).toBe(false);
  });
});
