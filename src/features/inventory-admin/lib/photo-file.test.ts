import { describe, expect, it } from 'vitest';
import {
  checkPhotoSource,
  fitWithin,
  MAX_PHOTOS,
  photosThatFit,
  PHOTO_MAX_SOURCE_BYTES,
} from './photo-file';

describe('checkPhotoSource', () => {
  it('takes JPG, PNG and WebP photos', () => {
    for (const type of ['image/jpeg', 'image/png', 'image/webp']) {
      expect(checkPhotoSource({ type, size: 4_000_000 })).toBeNull();
    }
  });

  it('refuses SVG, GIF, HEIC and anything else by type', () => {
    for (const type of ['image/svg+xml', 'image/gif', 'image/heic', 'application/pdf']) {
      expect(checkPhotoSource({ type, size: 1000 })).toBe('Choose a JPG, PNG or WebP photo.');
    }
  });

  it('refuses a source too big to decode, naming its size', () => {
    expect(checkPhotoSource({ type: 'image/jpeg', size: PHOTO_MAX_SOURCE_BYTES + 1 })).toBe(
      'That photo is 30.1 MB. Choose one under 30 MB.',
    );
  });
});

describe('fitWithin (1600px on the long edge)', () => {
  it('shrinks a landscape or portrait photo, keeping its shape', () => {
    expect(fitWithin(4000, 3000)).toEqual({ width: 1600, height: 1200 });
    expect(fitWithin(3000, 4000)).toEqual({ width: 1200, height: 1600 });
  });

  it('never enlarges a small photo', () => {
    expect(fitWithin(800, 600)).toEqual({ width: 800, height: 600 });
  });
});

describe('photosThatFit (spec §16: up to 5)', () => {
  it('takes every chosen photo while there is room', () => {
    expect(MAX_PHOTOS).toBe(5);
    expect(photosThatFit(3, 2)).toEqual({ take: 3, note: null });
  });

  it('takes only what fits and says so', () => {
    expect(photosThatFit(4, 3)).toEqual({
      take: 2,
      note: 'Only 2 more photos fit, so the first 2 were added.',
    });
    expect(photosThatFit(2, 4)).toEqual({
      take: 1,
      note: 'Only 1 more photo fits, so the first 1 was added.',
    });
  });

  it('takes none at 5', () => {
    expect(photosThatFit(1, 5)).toEqual({
      take: 0,
      note: 'This item already has 5 photos. Remove one to add another.',
    });
  });
});
