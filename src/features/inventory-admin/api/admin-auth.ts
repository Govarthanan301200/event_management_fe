import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { env } from '@/lib/env';

/**
 * The admin console's own Supabase session (decision 2026-11-29: "a separate login", spec §16).
 * A separate storage key keeps it apart from the planner session in the same browser, so signing
 * in or out of one never touches the other, and one person can be both. Created on first use, so
 * planners never start it.
 */
let client: SupabaseClient | null | undefined;

export function adminAuth(): SupabaseClient | null {
  if (client === undefined) {
    client =
      env.VITE_SUPABASE_URL && env.VITE_SUPABASE_PUBLISHABLE_KEY
        ? createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_PUBLISHABLE_KEY, {
            auth: { storageKey: 'wp-admin-auth' },
          })
        : null;
  }
  return client;
}

/** Current access token for admin API calls. */
export async function getAdminAccessToken(): Promise<string> {
  const auth = adminAuth();
  if (!auth) throw new Error('Sign-in is not configured');
  const { data } = await auth.auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new Error('Not signed in');
  return token;
}

/** Email and password only: an emailed link would need /admin in Supabase's redirect list. */
export async function signInAdmin(email: string, password: string): Promise<void> {
  const auth = adminAuth();
  if (!auth) throw new Error('Sign-in is not configured');
  const { error } = await auth.auth.signInWithPassword({ email, password });
  if (error) throw error;
}

export async function signOutAdmin(): Promise<void> {
  await adminAuth()?.auth.signOut();
}
