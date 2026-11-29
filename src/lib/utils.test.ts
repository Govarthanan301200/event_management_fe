import { describe, expect, it } from 'vitest';
import { cn, TYPE_STYLES } from './utils';

describe('cn knows the design-system type styles (bug 2026-11-29)', () => {
  it('keeps a text colour beside every type style', () => {
    for (const style of TYPE_STYLES) {
      expect(cn('text-primary-foreground', `text-${style}`)).toBe(
        `text-primary-foreground text-${style}`,
      );
    }
  });

  it("keeps the S1 button's white label: Button variant plus the submit bar's classes", () => {
    const merged = cn('bg-primary text-sm text-primary-foreground', 'h-12 w-full text-body-touch');
    expect(merged.split(' ')).toEqual(
      expect.arrayContaining(['bg-primary', 'text-primary-foreground', 'text-body-touch']),
    );
    // The type style replaces the stock size, as a later size should.
    expect(merged.split(' ')).not.toContain('text-sm');
  });

  it('still lets a later colour or type style win over an earlier one', () => {
    expect(cn('text-muted-foreground', 'text-danger')).toBe('text-danger');
    expect(cn('text-label', 'text-caption')).toBe('text-caption');
  });
});

describe('every component merges with this cn', () => {
  it("imports cn from '@/lib/utils', never the unconfigured package (ESLint skips components/ui)", () => {
    const sources = import.meta.glob<string>('/src/**/*.{ts,tsx}', {
      query: '?raw',
      import: 'default',
      eager: true,
    });
    const offenders = Object.entries(sources)
      .filter(([, text]) => /from\s+['"]cn['"]/.test(text))
      .map(([path]) => path);
    expect(Object.keys(sources).length).toBeGreaterThan(100);
    expect(offenders).toEqual([]);
  });
});
