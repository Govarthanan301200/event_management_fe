/**
 * The logo rule, checked in the browser before anything uploads (decision 2026-11-29). The server
 * checks again from the file's real bytes (Backend files.rules.ts), so this is only for a fast,
 * friendly message.
 */
export const LOGO_TYPES = ['image/png', 'image/jpeg', 'image/webp'] as const;
export const LOGO_MAX_BYTES = 2 * 1024 * 1024;
/** For the file picker's `accept`. */
export const LOGO_ACCEPT = LOGO_TYPES.join(',');

const MB = 1024 * 1024;

/** "3.4 MB" or "640 KB", rounded up so a file just over the limit never reads as the limit. */
export function formatFileSize(bytes: number): string {
  if (bytes >= MB) return `${Math.ceil((bytes * 10) / MB - 1e-9) / 10} MB`;
  return `${Math.max(1, Math.ceil(bytes / 1024 - 1e-9))} KB`;
}

/** A message to show, or null when the file may upload. */
export function checkLogoFile(file: { type: string; size: number }): string | null {
  if (!LOGO_TYPES.some((type) => type === file.type)) return 'Choose a PNG, JPG or WebP image.';
  if (file.size > LOGO_MAX_BYTES) {
    return `That file is ${formatFileSize(file.size)}. Logos can be up to 2 MB.`;
  }
  return null;
}
