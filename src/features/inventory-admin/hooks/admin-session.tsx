import { useEffect, useState, type ReactNode } from 'react';
import type { SessionState } from '@/features/auth';
import { adminAuth } from '../api/admin-auth';
import { AdminSessionContext } from './admin-session-store';

type AdminSessionProviderProps = { children: ReactNode };

/** The admin's Supabase session, for the /admin routes only. */
export function AdminSessionProvider({ children }: AdminSessionProviderProps) {
  const [state, setState] = useState<SessionState>(() =>
    adminAuth() ? { status: 'loading' } : { status: 'unconfigured' },
  );

  // External system: Supabase Auth's session store for the admin storage key.
  useEffect(() => {
    const auth = adminAuth();
    if (!auth) return;
    const { data } = auth.auth.onAuthStateChange((_event, session) => {
      setState(session ? { status: 'signed-in', session } : { status: 'signed-out' });
    });
    return () => {
      data.subscription.unsubscribe();
    };
  }, []);

  return <AdminSessionContext value={state}>{children}</AdminSessionContext>;
}
