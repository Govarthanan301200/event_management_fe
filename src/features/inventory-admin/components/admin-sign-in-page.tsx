import { Navigate } from 'react-router';
import { PasswordSignInForm } from '@/features/auth';
import { signInAdmin } from '../api/admin-auth';
import { useAdminSession } from '../hooks/admin-session-store';

/**
 * The console's own sign-in (spec §16 "a separate login"): email and password only (decision
 * 2026-11-29). It never signs the browser into the planner app.
 */
export function AdminSignInPage() {
  const session = useAdminSession();
  if (session.status === 'signed-in') return <Navigate to="/admin/items" replace />;
  const unconfigured = session.status === 'unconfigured';

  return (
    <main className="mx-auto flex w-full max-w-sm flex-col gap-6 px-4 py-16">
      <div className="flex flex-col gap-1">
        <h1 className="text-title-serif">Inventory admin</h1>
        <p className="text-body text-muted-foreground">Sign in with your admin account.</p>
      </div>
      {unconfigured ? (
        <p role="alert" className="text-body text-danger">
          ⚠ Sign-in isn&apos;t set up for this build. Add VITE_SUPABASE_URL and
          VITE_SUPABASE_PUBLISHABLE_KEY to .env.
        </p>
      ) : null}
      <PasswordSignInForm disabled={unconfigured} signIn={signInAdmin} />
    </main>
  );
}
