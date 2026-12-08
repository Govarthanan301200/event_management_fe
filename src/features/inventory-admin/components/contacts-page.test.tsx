import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { renderAt } from '@/features/catalogue/test/render';
import { createAdminServer, present } from '../test/admin-server';
import { ContactsPage } from './contacts-page';

vi.mock('../api/admin-auth', () => ({ getAdminAccessToken: () => Promise.resolve('admin-token') }));

const server = setupServer();
beforeAll(() => {
  server.listen({ onUnhandledFrame: 'error' });
});
afterEach(() => {
  server.resetHandlers();
});
afterAll(() => {
  server.close();
});

const twoContacts = [
  { id: 'k1', label: 'Chennai desk', phone: '+91 98400 12345', whatsappNumber: null, sortOrder: 0 },
  {
    id: 'k2',
    label: 'Madurai desk',
    phone: '+91 94430 55555',
    whatsappNumber: '+91 94430 66666',
    sortOrder: 1,
  },
];

function start(contacts = twoContacts) {
  const backend = createAdminServer({ contacts: contacts.map((c) => ({ ...c })) });
  server.use(...backend.handlers);
  renderAt('/admin/contacts', <ContactsPage />);
  return backend;
}

describe('S16 Admin contacts (spec §16: who Enquire calls or messages)', () => {
  it('explains that without a contact planners can’t enquire', async () => {
    start([]);
    expect(
      await screen.findByRole('heading', { name: 'Add your first contact' }),
    ).toBeInTheDocument();
    expect(screen.getByText(/planners can't call or message you from Enquire/)).toBeInTheDocument();
  });

  it('marks the first contact as the default, and shows the WhatsApp fallback in words', async () => {
    start();
    const list = await screen.findByRole('list', { name: 'Admin contacts' });
    const [chennai, madurai] = within(list).getAllByRole('listitem');
    expect(within(present(chennai)).getByText('Default')).toBeInTheDocument();
    expect(
      within(present(chennai)).getByText('+91 98400 12345 · WhatsApp: same number'),
    ).toBeInTheDocument();
    expect(within(present(madurai)).queryByText('Default')).not.toBeInTheDocument();
    expect(
      within(present(madurai)).getByText('+91 94430 55555 · WhatsApp: +91 94430 66666'),
    ).toBeInTheDocument();
  });

  it('adds a contact after checking the phone number', async () => {
    const user = userEvent.setup();
    const backend = start([]);
    await user.click(await screen.findByRole('button', { name: 'Add contact' }));
    const dialog = await screen.findByRole('dialog', { name: 'Add contact' });
    await user.type(within(dialog).getByLabelText('Label'), 'Chennai desk');
    await user.type(within(dialog).getByLabelText('Phone'), 'call me');
    await user.click(within(dialog).getByRole('button', { name: 'Add contact' }));
    expect(
      await within(dialog).findByText('Use digits, spaces and an optional leading +'),
    ).toBeInTheDocument();
    expect(backend.calls).toEqual([]);

    await user.clear(within(dialog).getByLabelText('Phone'));
    await user.type(within(dialog).getByLabelText('Phone'), '98400 12345');
    await user.click(within(dialog).getByRole('button', { name: 'Add contact' }));
    expect(await screen.findByText('98400 12345 · WhatsApp: same number')).toBeInTheDocument();
    expect(backend.calls).toContainEqual({
      method: 'POST',
      path: '/contacts',
      body: { label: 'Chennai desk', phone: '98400 12345', whatsappNumber: '' },
    });
  });

  it('makes another contact the default by moving it up', async () => {
    const user = userEvent.setup();
    const backend = start();
    await user.click(await screen.findByRole('button', { name: 'Actions for Madurai desk' }));
    await user.click(screen.getByRole('menuitem', { name: 'Move up' }));
    await waitFor(() => {
      expect(backend.calls).toContainEqual({
        method: 'PUT',
        path: '/contacts/order',
        body: { ids: ['k2', 'k1'] },
      });
    });
  });

  it('deletes a contact after confirming', async () => {
    const user = userEvent.setup();
    const backend = start();
    await user.click(await screen.findByRole('button', { name: 'Actions for Madurai desk' }));
    await user.click(screen.getByRole('menuitem', { name: 'Delete' }));
    const dialog = await screen.findByRole('alertdialog', { name: 'Delete Madurai desk?' });
    await user.click(within(dialog).getByRole('button', { name: 'Delete contact' }));
    expect(await screen.findByText('Contact deleted')).toBeInTheDocument();
    expect(backend.calls).toContainEqual({
      method: 'DELETE',
      path: '/contacts/k2',
      body: undefined,
    });
  });
});
