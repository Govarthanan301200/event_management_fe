import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router';
import { adminKeys } from '../api/inventory-admin.api';
import { signOutAdmin } from '../api/admin-auth';

/** Ends only the admin session; a planner session in the same browser stays signed in. */
export function useAdminSignOut() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  return () => {
    void signOutAdmin().then(() => {
      // Contacts hold phone numbers (DPDP): drop every admin query with the session.
      queryClient.removeQueries({ queryKey: adminKeys.all });
      void navigate('/admin/sign-in');
    });
  };
}
