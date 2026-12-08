import { describe, expect, it } from 'vitest';
import { formatFileSize } from '@/lib/format';
import { checkLogoFile, LOGO_MAX_BYTES } from './logo-file';

describe('checkLogoFile (same rule as the server)', () => {
  it('allows PNG, JPG and WebP up to 2 MB', () => {
    expect(checkLogoFile({ type: 'image/png', size: 1 })).toBeNull();
    expect(checkLogoFile({ type: 'image/jpeg', size: LOGO_MAX_BYTES })).toBeNull();
    expect(checkLogoFile({ type: 'image/webp', size: 500_000 })).toBeNull();
  });

  it('refuses SVG, GIF, HEIC and files with no type', () => {
    for (const type of ['image/svg+xml', 'image/gif', 'image/heic', '']) {
      expect(checkLogoFile({ type, size: 100 })).toBe('Choose a PNG, JPG or WebP image.');
    }
  });

  it('names the size of a file over 2 MB', () => {
    expect(checkLogoFile({ type: 'image/png', size: 3.4 * 1024 * 1024 })).toBe(
      'That file is 3.4 MB. Logos can be up to 2 MB.',
    );
    expect(checkLogoFile({ type: 'image/png', size: LOGO_MAX_BYTES + 1 })).toBe(
      'That file is 2.1 MB. Logos can be up to 2 MB.',
    );
  });
});

describe('formatFileSize', () => {
  it('reads in MB from 1 MB, else KB, rounding up', () => {
    expect(formatFileSize(2 * 1024 * 1024)).toBe('2 MB');
    expect(formatFileSize(640 * 1024)).toBe('640 KB');
    expect(formatFileSize(10)).toBe('1 KB');
  });
});
