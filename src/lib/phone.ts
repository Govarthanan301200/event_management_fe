import { z } from 'zod';

/** Phone input rules, the same limits as the backend (`events.schema.ts` phone). */
const phonePattern = /^\+?[0-9 ()-]+$/;
const hasPhoneDigits = (value: string) => {
  const digits = value.replace(/\D/g, '').length;
  return digits >= 8 && digits <= 15;
};

export const phoneField = z
  .string()
  .trim()
  .min(1, 'Enter a phone number')
  .regex(phonePattern, 'Use digits, spaces and an optional leading +')
  .refine(hasPhoneDigits, 'Enter a phone number with 8 to 15 digits');

/** Empty means "none". */
export const optionalPhoneField = z
  .string()
  .trim()
  .refine(
    (value) => value === '' || phonePattern.test(value),
    'Use digits, spaces and an optional leading +',
  )
  .refine(
    (value) => value === '' || hasPhoneDigits(value),
    'Enter a phone number with 8 to 15 digits',
  );

/** `tel:` link target: keep + and digits only. */
export function telHref(phone: string): string {
  return `tel:${phone.replace(/[^\d+]/g, '')}`;
}

/**
 * WhatsApp link (spec §9, §16). wa.me needs the country code: a 10-digit number is assumed Indian
 * (+91), the app's market. `text` pre-fills the message.
 */
export function whatsAppHref(phone: string, text?: string): string {
  const digits = phone.replace(/\D/g, '');
  const international = digits.length === 10 ? `91${digits}` : digits.replace(/^0+/, '');
  return `https://wa.me/${international}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
}
