import { useQuery } from '@tanstack/react-query';
import { adminMeOptions } from '../api/inventory-admin.api';

export function useAdminMe(enabled: boolean) {
  return useQuery({ ...adminMeOptions(), enabled });
}
