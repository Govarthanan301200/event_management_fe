import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  companyKeys,
  companyProfileOptions,
  removeCompanyLogo,
  renameCompany,
  setCompanyLogo,
  uploadLogoFile,
} from '../api/company.api';
import type { CompanyProfile } from '../api/company.schema';

export function useCompanyProfile() {
  return useQuery(companyProfileOptions());
}

/** Every write returns the saved profile, so the cache takes it as is. */
function useSaveProfile<Variables>(mutationFn: (variables: Variables) => Promise<CompanyProfile>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: (saved) => {
      queryClient.setQueryData(companyKeys.profile(), saved);
    },
  });
}

export function useRenameCompany() {
  return useSaveProfile(renameCompany);
}

/** Upload, check, then attach: the logo is live once this resolves. */
export function useUploadLogo() {
  return useSaveProfile(async (file: File) => setCompanyLogo(await uploadLogoFile(file)));
}

/** Also the Undo of a removal: puts a kept file back. */
export function useRestoreLogo() {
  return useSaveProfile(setCompanyLogo);
}

export function useRemoveLogo() {
  return useSaveProfile(removeCompanyLogo);
}
