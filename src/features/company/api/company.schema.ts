import { z } from 'zod';

/** GET/PATCH /company: spec §3 Company profile. `logo: null` shows the gold monogram on S1. */
export const companyProfileSchema = z.object({
  id: z.string(),
  name: z.string(),
  logo: z.object({ fileId: z.string().nullable(), url: z.string() }).nullable(),
});
export type CompanyProfile = z.infer<typeof companyProfileSchema>;
