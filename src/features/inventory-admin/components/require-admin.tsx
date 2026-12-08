import { Navigate, Outlet } from 'react-router';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ApiError } from '@/lib/api-client';
import { useAdminMe } from '../hooks/use-admin';
import { useAdminSession } from '../hooks/admin-session-store';
import { useAdminSignOut } from '../hooks/use-admin-sign-out';

/**
 * Guards the console. The API checks admin_users on every request; this only routes the UI and
 * explains a signed-in account that isn't an admin.
 */
export function RequireAdmin() {
  const session = useAdminSession();
  const me = useAdminMe(session.status === 'signed-in');
  const signOut = useAdminSignOut();

  if (session.status === 'loading' || (session.status === 'signed-in' && me.isPending)) {
    return (
      <div aria-busy="true" aria-label="Loading" className="mx-auto max-w-5xl p-8">
        <Skeleton className="h-9 w-48" />
      </div>
    );
  }
  if (session.status !== 'signed-in') return <Navigate to="/admin/sign-in" replace />;
  if (me.isError) {
    const forbidden = me.error instanceof ApiError && me.error.status === 403;
    return (
      <main className="mx-auto flex w-full max-w-sm flex-col items-start gap-4 px-4 py-16">
        <h1 className="text-title-serif">Inventory admin</h1>
        <p role="alert" className="text-body text-danger">
          ⚠{' '}
          {forbidden
            ? "This account doesn't have admin access."
            : "Couldn't check your admin access. Check your connection and try again."}
        </p>
        <div className="flex gap-2">
          {forbidden ? null : (
            <Button variant="outline" onClick={() => void me.refetch()}>
              Try again
            </Button>
          )}
          <Button variant={forbidden ? 'outline' : 'ghost'} onClick={signOut}>
            Sign out
          </Button>
        </div>
      </main>
    );
  }
  return <Outlet />;
}
