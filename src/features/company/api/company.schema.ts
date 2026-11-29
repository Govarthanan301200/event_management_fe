import { z } from 'zod';

/** GET/PATCH /company: spec §3 Company profile. `logo: null` shows the gold monogram on S1. */
export const companyProfileSchema = z.object({
  id: z.string(),
  name: z.string(),
  logo: z.object({ fileId: z.string().nullable(), url: z.string() }).nullable(),
});
export type CompanyProfile = z.infer<typeof companyProfileSchema>;

/** POST /files/uploads: a presigned PUT; send exactly `headers` (they are signed). */
export const uploadSchema = z.object({
  fileId: z.string(),
  uploadUrl: z.string(),
  method: z.literal('PUT'),
  headers: z.record(z.string(), z.string()),
  expiresAt: z.string(),
});
export type Upload = z.infer<typeof uploadSchema>;

export const uploadedFileSchema = z.object({
  id: z.string(),
  url: z.string(),
  contentType: z.string(),
  sizeBytes: z.number(),
});
