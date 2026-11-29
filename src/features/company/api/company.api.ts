import { queryOptions } from '@tanstack/react-query';
import { getAccessToken } from '@/features/auth/api/supabase';
import { ApiError, apiRequest, dataOf } from '@/lib/api-client';
import { companyProfileSchema, uploadedFileSchema, uploadSchema } from './company.schema';

export const companyKeys = {
  all: ['company'] as const,
  profile: () => [...companyKeys.all, 'profile'] as const,
};

const profile = dataOf(companyProfileSchema);

export function companyProfileOptions() {
  return queryOptions({
    queryKey: companyKeys.profile(),
    queryFn: async () => apiRequest('/api/v1/company', profile, { token: await getAccessToken() }),
  });
}

export async function renameCompany(name: string) {
  return apiRequest('/api/v1/company', profile, {
    method: 'PATCH',
    token: await getAccessToken(),
    body: { name },
  });
}

/** Attaches a checked upload, or brings back a just-removed logo (Undo). */
export async function setCompanyLogo(fileId: string) {
  return apiRequest('/api/v1/company/logo', profile, {
    method: 'PUT',
    token: await getAccessToken(),
    body: { fileId },
  });
}

export async function removeCompanyLogo() {
  return apiRequest('/api/v1/company/logo', profile, {
    method: 'DELETE',
    token: await getAccessToken(),
  });
}

/**
 * The storage rule's three steps: ask for a presigned PUT, send the file straight to storage
 * (never through the API), then let the server check it. Returns the checked file's id.
 */
export async function uploadLogoFile(file: File): Promise<string> {
  const token = await getAccessToken();
  const upload = await apiRequest('/api/v1/files/uploads', dataOf(uploadSchema), {
    method: 'POST',
    token,
    body: { use: 'company_logo', contentType: file.type, sizeBytes: file.size },
  });
  const put = await fetch(upload.uploadUrl, {
    method: upload.method,
    headers: upload.headers,
    body: file,
  }).catch(() => null);
  if (!put?.ok)
    throw new ApiError(put?.status ?? 0, "The logo didn't upload. Try again.", 'UPLOAD_FAILED');
  const checked = await apiRequest(
    `/api/v1/files/${upload.fileId}/complete`,
    dataOf(uploadedFileSchema),
    { method: 'POST', token },
  );
  return checked.id;
}
