import { formatFileSize } from '@/lib/format';

/**
 * Inventory photos (spec §16, decision 2026-11-29). The browser shrinks each photo before upload,
 * which also drops EXIF data such as the GPS location a phone records. The server checks the
 * result again from its bytes (Backend files.rules.ts: PNG, JPG or WebP up to 5 MB).
 */
export const MAX_PHOTOS = 5;
/** Longest edge after resizing. */
export const PHOTO_MAX_EDGE = 1600;
/** What the server accepts after resizing. */
export const PHOTO_MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
/** A camera original larger than this is refused before decoding (it would stall the tab). */
export const PHOTO_MAX_SOURCE_BYTES = 30 * 1024 * 1024;
export const PHOTO_ACCEPT = 'image/png,image/jpeg,image/webp';
const SOURCE_TYPES = ['image/png', 'image/jpeg', 'image/webp'];

/** A message to show, or null when the chosen file may be resized and uploaded. */
export function checkPhotoSource(file: { type: string; size: number }): string | null {
  if (!SOURCE_TYPES.includes(file.type)) return 'Choose a JPG, PNG or WebP photo.';
  if (file.size > PHOTO_MAX_SOURCE_BYTES) {
    return `That photo is ${formatFileSize(file.size)}. Choose one under ${formatFileSize(PHOTO_MAX_SOURCE_BYTES)}.`;
  }
  return null;
}

/** The size to draw at: within `maxEdge` on the longest side, never enlarged. */
export function fitWithin(
  width: number,
  height: number,
  maxEdge = PHOTO_MAX_EDGE,
): { width: number; height: number } {
  const scale = Math.min(1, maxEdge / Math.max(width, height));
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

/** How many of the chosen files fit, and the note to show when some don't. */
export function photosThatFit(
  chosen: number,
  current: number,
): { take: number; note: string | null } {
  const room = Math.max(0, MAX_PHOTOS - current);
  const take = Math.min(chosen, room);
  if (take === chosen) return { take, note: null };
  if (take === 0)
    return { take, note: 'This item already has 5 photos. Remove one to add another.' };
  return {
    take,
    note: `Only ${String(take)} more ${take === 1 ? 'photo fits' : 'photos fit'}, so the first ${String(take)} ${take === 1 ? 'was' : 'were'} added.`,
  };
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  type: string,
  quality: number,
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob(resolve, type, quality);
  });
}

/**
 * Draws the photo at most 1600px on its long edge and re-encodes it as WebP, or JPEG where the
 * browser can't encode WebP (older Safari returns PNG for an unknown type). Throws a message the
 * admin can act on when the file can't be read.
 */
export async function resizePhoto(file: Blob): Promise<Blob> {
  const bitmap = await createImageBitmap(file).catch(() => null);
  if (!bitmap) throw new Error("Couldn't read that photo. Choose a JPG, PNG or WebP photo.");
  const size = fitWithin(bitmap.width, bitmap.height);
  const canvas = document.createElement('canvas');
  canvas.width = size.width;
  canvas.height = size.height;
  const context = canvas.getContext('2d');
  if (!context) throw new Error("Couldn't prepare that photo. Try again.");
  context.drawImage(bitmap, 0, 0, size.width, size.height);
  bitmap.close();
  const webp = await canvasToBlob(canvas, 'image/webp', 0.82);
  const blob = webp?.type === 'image/webp' ? webp : await canvasToBlob(canvas, 'image/jpeg', 0.85);
  if (!blob) throw new Error("Couldn't prepare that photo. Try again.");
  if (blob.size > PHOTO_MAX_UPLOAD_BYTES)
    throw new Error('That photo is still too large after resizing.');
  return blob;
}
