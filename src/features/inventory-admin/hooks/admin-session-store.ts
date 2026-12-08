import { createContext, use } from 'react';
import type { SessionState } from '@/features/auth';

export const AdminSessionContext = createContext<SessionState>({ status: 'loading' });

/** The admin console's Supabase session (separate from the planner's). */
export function useAdminSession(): SessionState {
  return use(AdminSessionContext);
}
