import { useState } from 'react';
import { SortableList } from '@/components/shared/sortable-list';
import { Button } from '@/components/ui/button';
import { useOnline } from '@/hooks/use-online';
import { moveBy, moveTo } from '@/lib/order';
import type { AdminContact } from '../api/inventory-admin.schema';
import {
  useContacts,
  useCreateContact,
  useDeleteContact,
  useReorderContacts,
  useUpdateContact,
} from '../hooks/use-contacts';
import { ConfirmDeleteDialog } from './confirm-delete-dialog';
import { ContactDialog } from './contact-dialog';
import { ContactRow } from './contact-row';
import { EmptyState, ListSkeleton, LoadError } from './list-states';

type DialogState =
  | { kind: 'add' }
  | { kind: 'edit'; contact: AdminContact }
  | { kind: 'delete'; contact: AdminContact }
  | null;

/**
 * S16 Admin contacts (spec §16): who Enquire calls or messages. The first is the default
 * (decision 2026-11-29); planners can pick another when there are several.
 */
export function ContactsPage() {
  const query = useContacts();
  const create = useCreateContact();
  const update = useUpdateContact();
  const remove = useDeleteContact();
  const reorder = useReorderContacts();
  const online = useOnline();
  const [dialog, setDialog] = useState<DialogState>(null);

  const heading = (
    <header className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex flex-col gap-1">
        <h1 id="contacts-heading" className="text-heading">
          Admin contacts
        </h1>
        <p className="text-body text-muted-foreground">
          Planners call or message these when they enquire. The first is the default.
        </p>
      </div>
      <Button
        disabled={!online}
        onClick={() => {
          setDialog({ kind: 'add' });
        }}
      >
        Add contact
      </Button>
    </header>
  );

  let body;
  if (query.isPending)
    body = <ListSkeleton label="Loading contacts" rows={3} rowClassName="h-14" />;
  else if (query.isError) {
    body = <LoadError message="Couldn't load the contacts." onRetry={() => void query.refetch()} />;
  } else if (query.data.length === 0) {
    body = (
      <EmptyState title="Add your first contact">
        Without one, planners can&apos;t call or message you from Enquire.
      </EmptyState>
    );
  } else {
    const contacts = query.data;
    const ids = contacts.map((contact) => contact.id);
    body = (
      <SortableList
        ids={ids}
        nameOf={(id) => contacts.find((contact) => contact.id === id)?.label ?? 'contact'}
        onMove={(id, overId) => {
          reorder.mutate(moveTo(ids, id, overId));
        }}
      >
        <ul
          aria-label="Admin contacts"
          className="divide-y divide-border rounded-md border border-border bg-card"
        >
          {contacts.map((contact, index) => (
            <ContactRow
              key={contact.id}
              contact={contact}
              isDefault={index === 0}
              disabled={!online}
              actions={[
                {
                  label: 'Edit',
                  disabled: !online,
                  onSelect: () => {
                    setDialog({ kind: 'edit', contact });
                  },
                },
                {
                  label: 'Move up',
                  disabled: !online || index === 0,
                  onSelect: () => {
                    reorder.mutate(moveBy(ids, contact.id, -1));
                  },
                },
                {
                  label: 'Move down',
                  disabled: !online || index === contacts.length - 1,
                  onSelect: () => {
                    reorder.mutate(moveBy(ids, contact.id, 1));
                  },
                },
                {
                  label: 'Delete',
                  tone: 'danger',
                  disabled: !online,
                  onSelect: () => {
                    setDialog({ kind: 'delete', contact });
                  },
                },
              ]}
            />
          ))}
        </ul>
      </SortableList>
    );
  }

  return (
    <section aria-labelledby="contacts-heading" className="flex max-w-2xl flex-col gap-6">
      {heading}
      {body}
      {dialog?.kind === 'add' || dialog?.kind === 'edit' ? (
        <ContactDialog
          contact={dialog.kind === 'edit' ? dialog.contact : null}
          onClose={() => {
            setDialog(null);
          }}
          onSubmit={(input) =>
            dialog.kind === 'edit'
              ? update.mutateAsync({ id: dialog.contact.id, change: input })
              : create.mutateAsync(input)
          }
        />
      ) : null}
      {dialog?.kind === 'delete' ? (
        <ConfirmDeleteDialog
          title={`Delete ${dialog.contact.label}?`}
          description="Planners can no longer call or message this number from Enquire."
          confirmLabel="Delete contact"
          doneMessage="Contact deleted"
          run={() => remove.mutateAsync(dialog.contact.id)}
          onClose={() => {
            setDialog(null);
          }}
        />
      ) : null}
    </section>
  );
}
