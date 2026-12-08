import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  adminKeys,
  contactsOptions,
  createContact,
  deleteContact,
  reorderContacts,
  updateContact,
} from '../api/inventory-admin.api';
import type { ContactInput } from '../api/inventory-admin.schema';
import { useOptimisticReorder } from './use-reorder';

export function useContacts() {
  return useQuery(contactsOptions());
}

function useRefresh() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: adminKeys.contacts() });
}

export function useCreateContact() {
  const refresh = useRefresh();
  return useMutation({ mutationFn: createContact, onSuccess: refresh });
}

export function useUpdateContact() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: ({ id, change }: { id: string; change: Partial<ContactInput> }) =>
      updateContact(id, change),
    onSuccess: refresh,
  });
}

export function useDeleteContact() {
  const refresh = useRefresh();
  return useMutation({ mutationFn: deleteContact, onSuccess: refresh });
}

export function useReorderContacts() {
  return useOptimisticReorder(adminKeys.contacts(), reorderContacts);
}
