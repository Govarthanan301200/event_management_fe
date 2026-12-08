import { onlineManager } from '@tanstack/react-query';
import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { renderAt } from '@/features/catalogue/test/render';
import { createAdminServer, present } from '../test/admin-server';
import { CategoriesPage } from './categories-page';

vi.mock('../api/admin-auth', () => ({ getAdminAccessToken: () => Promise.resolve('admin-token') }));

const server = setupServer();
beforeAll(() => {
  server.listen({ onUnhandledFrame: 'error' });
});
afterEach(() => {
  server.resetHandlers();
  onlineManager.setOnline(true);
});
afterAll(() => {
  server.close();
});

function start(options: Parameters<typeof createAdminServer>[0] = {}) {
  const backend = createAdminServer(options);
  server.use(...backend.handlers);
  renderAt('/admin/categories', <CategoriesPage />);
  return backend;
}

describe('S16 Categories (spec §16)', () => {
  it('lists active categories with what planners see, and archived ones apart', async () => {
    start();
    const list = await screen.findByRole('list', { name: 'Categories' });
    const [chandeliers, lighting] = within(list).getAllByRole('listitem');
    expect(
      within(present(chandeliers)).getByText('Chandeliers and Hanging Decor'),
    ).toBeInTheDocument();
    expect(within(present(chandeliers)).getByText('2 items · 1 shown')).toBeInTheDocument();
    expect(within(present(lighting)).getByText('No items')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Archived categories \(1\)/ })).toBeInTheDocument();
  });

  it('adds a category, and shows the server’s message for a duplicate name', async () => {
    const user = userEvent.setup();
    const backend = start();
    await user.click(await screen.findByRole('button', { name: 'Add category' }));
    const dialog = await screen.findByRole('dialog', { name: 'Add category' });
    await user.type(within(dialog).getByLabelText('Name'), 'old STOCK');
    await user.click(within(dialog).getByRole('button', { name: 'Add category' }));
    expect(
      await within(dialog).findByText(
        'A category named "old STOCK" is archived. Restore it instead.',
      ),
    ).toBeInTheDocument();
    await user.clear(within(dialog).getByLabelText('Name'));
    await user.type(within(dialog).getByLabelText('Name'), 'Generators');
    await user.click(within(dialog).getByRole('button', { name: 'Add category' }));
    expect(await screen.findByText('Generators')).toBeInTheDocument();
    expect(backend.calls).toContainEqual({
      method: 'POST',
      path: '/inventory/categories',
      body: { name: 'Generators' },
    });
  });

  it('archives with a toast naming the hidden items, and Undo restores it', async () => {
    const user = userEvent.setup();
    const backend = start();
    await user.click(
      await screen.findByRole('button', { name: 'Actions for Chandeliers and Hanging Decor' }),
    );
    await user.click(screen.getByRole('menuitem', { name: 'Archive' }));
    expect(
      await screen.findByText(
        'Archived Chandeliers and Hanging Decor. Its 2 items are hidden from planners.',
      ),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Undo' }));
    await waitFor(() => {
      expect(backend.calls).toContainEqual({
        method: 'PATCH',
        path: '/inventory/categories/c1',
        body: { archived: false },
      });
    });
  });

  it('deletes only an empty category, after confirming', async () => {
    const user = userEvent.setup();
    const backend = start();
    await user.click(
      await screen.findByRole('button', { name: 'Actions for Chandeliers and Hanging Decor' }),
    );
    expect(screen.getByRole('menuitem', { name: /Delete/ })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    expect(screen.getByText('Only an empty category can be deleted')).toBeInTheDocument();
    await user.keyboard('{Escape}');

    await user.click(screen.getByRole('button', { name: 'Actions for Lighting' }));
    await user.click(screen.getByRole('menuitem', { name: 'Delete' }));
    const dialog = await screen.findByRole('alertdialog', { name: 'Delete Lighting?' });
    await user.click(within(dialog).getByRole('button', { name: 'Delete category' }));
    expect(await screen.findByText('Category deleted')).toBeInTheDocument();
    expect(backend.calls).toContainEqual({
      method: 'DELETE',
      path: '/inventory/categories/c2',
      body: undefined,
    });
  });

  it('moves a category down with the full order, archived ones last', async () => {
    const user = userEvent.setup();
    const backend = start();
    await user.click(
      await screen.findByRole('button', { name: 'Actions for Chandeliers and Hanging Decor' }),
    );
    await user.click(screen.getByRole('menuitem', { name: 'Move down' }));
    await waitFor(() => {
      expect(backend.calls).toContainEqual({
        method: 'PUT',
        path: '/inventory/categories/order',
        body: { ids: ['c2', 'c1', 'c3'] },
      });
    });
  });

  it('invites the first category; nothing can be added offline', async () => {
    start({ empty: true });
    expect(
      await screen.findByRole('heading', { name: 'Add your first category' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add category' })).toBeEnabled();
    act(() => {
      onlineManager.setOnline(false);
    });
    expect(screen.getByRole('button', { name: 'Add category' })).toBeDisabled();
  });
});
