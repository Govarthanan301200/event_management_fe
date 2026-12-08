import { z } from 'zod';
import { ApiError } from '@/lib/api-client';

/** A presigned PUT from the API (`/files/uploads`, admin photo uploads); send exactly `headers`. */
export const uploadSchema = z.object({
  fileId: z.string(),
  uploadUrl: z.string(),
  method: z.literal('PUT'),
  headers: z.record(z.string(), z.string()),
  expiresAt: z.string(),
});
export type Upload = z.infer<typeof uploadSchema>;

/** The file the server checked (size and magic bytes) after the PUT. */
export const uploadedFileSchema = z.object({
  id: z.string(),
  url: z.string(),
  contentType: z.string(),
  sizeBytes: z.number(),
});
export type UploadedFile = z.infer<typeof uploadedFileSchema>;

/**
 * The storage rule's middle step: send the bytes straight to storage, never through the API
 * (company logos, inventory photos). Throws `UPLOAD_FAILED` with `failMessage` on any failure.
 */
export async function putToStorage(upload: Upload, body: Blob, failMessage: string): Promise<void> {
  const put = await fetch(upload.uploadUrl, {
    method: upload.method,
    headers: upload.headers,
    body,
  }).catch(() => null);
  if (!put?.ok) throw new ApiError(put?.status ?? 0, failMessage, 'UPLOAD_FAILED');
}
