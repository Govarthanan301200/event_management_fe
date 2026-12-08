import { queryOptions, useQuery } from '@tanstack/react-query';
import { z } from 'zod';
import { getAccessToken } from '@/features/auth/api/supabase';
import { apiRequest, ApiError } from '@/lib/api-client';

/**
 * Whether the signed-in planner is also an inventory admin (user request 2026-12-08: a sidebar
 * link to the console, for admins only). The server answers from `admin_users` on
 * `GET /api/v1/admin/me`: 403 means "not an admin". Read here rather than through the
 * inventory-admin feature, so planners never load the console's code.
 */
export function adminAccessOptions() {
  return queryOptions({
    queryKey: ['planner', 'admin-access'] as const,
    queryFn: async () => {
      try {
        await apiRequest('/api/v1/admin/me', z.unknown(), { token: await getAccessToken() });
        return true;
      } catch (error) {
        if (error instanceof ApiError && error.status === 403) return false;
        throw error;
      }
    },
    // Admin rights change rarely; sign-out clears the cache.
    staleTime: 10 * 60 * 1000,
    retry: false,
  });
}

/** True only once the server has said so; hidden while loading, on error and offline. */
export function useAdminAccess(): boolean {
  return useQuery(adminAccessOptions()).data === true;
}
