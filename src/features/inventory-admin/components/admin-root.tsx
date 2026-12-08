import { Outlet } from 'react-router';
import { AdminSessionProvider } from '../hooks/admin-session';

/** Spec §16 S16: everything under /admin, with its own session. Loaded only on /admin (lazy route). */
export function AdminRoot() {
  return (
    <AdminSessionProvider>
      <Outlet />
    </AdminSessionProvider>
  );
}
