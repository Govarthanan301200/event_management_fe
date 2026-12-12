import { onlineManager } from '@tanstack/react-query';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { renderAt } from '@/features/catalogue/test/render';
import type * as PhotoFile from '../lib/photo-file';
import { createAdminServer, present, STORAGE } from '../test/admin-server';
import { ItemsPage } from './items-page';

vi.mock('../api/admin-auth', () => ({ getAdminAccessToken: () => Promise.resolve('admin-token') }));
// jsdom can't decode or draw images: the resize step returns a small WebP stand-in.
vi.mock('../lib/photo-file', async (importOriginal) => {
  const actual = await importOriginal<typeof PhotoFile>();
  return {
    ...actual,
    resizePhoto: () => Promise.resolve(new Blob(['webp'], { type: 'image/webp' })),
  };
});

const server = setupServer();
beforeAll(() => {
  server.listen({ onUnhandledFrame: 'error' });
  Object.assign(URL, { createObjectURL: () => 'blob:preview', revokeObjectURL: () => undefined });
});
afterEach(() => {
  server.resetHandlers();
  onlineManager.setOnline(true);
});
afterAll(() => {
  server.close();
});

function start(path = '/admin/items', options: Parameters<typeof createAdminServer>[0] = {}) {
  const backend = createAdminServer(options);
  server.use(...backend.handlers);
  const { router } = renderAt(path, <ItemsPage />);
  return { backend, router };
}

const photo = (name = 'stage.jpg') => new File(['jpeg'], name, { type: 'image/jpeg' });
const rows = () =>
  within(screen.getByRole('list', { name: 'Inventory items' })).getAllByRole('listitem');

async function openRowMenu(user: ReturnType<typeof userEvent.setup>, name: string) {
  await user.click(await screen.findByRole('button', { name: `Actions for ${name}` }));
}

describe('S16 items list (spec §16)', () => {
  it('shows photo, name, category, unit, rate and what planners see, in words', async () => {
    start();
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Inventory items' }),
    ).toBeInTheDocument();
    expect(await screen.findByRole('button', { name: 'Crystal chandelier' })).toBeInTheDocument();
    const [crystal, brass, mirror] = rows();
    expect(within(present(crystal)).getAllByText('Shown')[0]).toBeInTheDocument();
    expect(within(present(crystal)).getByText('₹1,200')).toBeInTheDocument();
    expect(within(present(brass)).getAllByText('Hidden')[0]).toBeInTheDocument();
    expect(within(present(brass)).getByText('—')).toBeInTheDocument();
    // An item in an archived category is hidden from planners whatever its toggle says.
    expect(
      within(present(mirror)).getAllByText('Hidden · category archived')[0],
    ).toBeInTheDocument();
    expect(screen.getByText('Choose one category to change the order.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Reorder/ })).not.toBeInTheDocument();
  });

  it('reorders only within one category: drag handles and Move later appear, and the order is saved', async () => {
    const user = userEvent.setup();
    const { backend } = start('/admin/items?category=c1');
    expect(
      await screen.findByRole('button', { name: 'Reorder Crystal chandelier' }),
    ).toBeInTheDocument();
    expect(screen.queryByText('Choose one category to change the order.')).not.toBeInTheDocument();
    await openRowMenu(user, 'Crystal chandelier');
    await user.click(screen.getByRole('menuitem', { name: 'Move later' }));
    await waitFor(() => {
      expect(backend.calls).toContainEqual({
        method: 'PUT',
        path: '/inventory/categories/c1/items/order',
        body: { ids: ['i2', 'i1'] },
      });
    });
  });

  it('hides an item from planners from its menu', async () => {
    const user = userEvent.setup();
    const { backend } = start();
    await openRowMenu(user, 'Crystal chandelier');
    await user.click(screen.getByRole('menuitem', { name: 'Hide from planners' }));
    expect(
      await screen.findByText('Crystal chandelier is hidden from planners'),
    ).toBeInTheDocument();
    expect(backend.calls).toContainEqual({
      method: 'PATCH',
      path: '/inventory/items/i1',
      body: { visible: false },
    });
  });

  it('deletes an item after confirming', async () => {
    const user = userEvent.setup();
    const { backend } = start();
    await openRowMenu(user, 'Brass tiered chandelier');
    await user.click(screen.getByRole('menuitem', { name: 'Delete' }));
    const dialog = await screen.findByRole('alertdialog', {
      name: 'Delete Brass tiered chandelier?',
    });
    await user.click(within(dialog).getByRole('button', { name: 'Delete item' }));
    expect(await screen.findByText('Item deleted')).toBeInTheDocument();
    expect(backend.calls).toContainEqual({
      method: 'DELETE',
      path: '/inventory/items/i2',
      body: undefined,
    });
  });

  it('invites the first item, and offers Clear filters when nothing matches', async () => {
    const user = userEvent.setup();
    start('/admin/items', { empty: true });
    expect(await screen.findByRole('heading', { name: 'Add your first item' })).toBeInTheDocument();
    server.resetHandlers();
    const { router } = start('/admin/items?q=zzz');
    expect(await screen.findAllByRole('heading', { name: 'No items match' })).not.toHaveLength(0);
    await user.click(present(screen.getAllByRole('button', { name: 'Clear filters' })[0]));
    await waitFor(() => {
      expect(router.state.location.search).toBe('');
    });
  });

  it('shows a load error with Try again', async () => {
    start('/admin/items', { failItems: true });
    expect(await screen.findByText(/Couldn't load the items/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
  });

  it('can’t add or change anything offline', async () => {
    onlineManager.setOnline(false);
    start();
    expect(await screen.findByRole('button', { name: 'Add item' })).toBeDisabled();
  });
});

describe('S16 edit panel', () => {
  it('adds a new item hidden, then keeps the panel open on it for photos', async () => {
    const user = userEvent.setup();
    const { backend, router } = start('/admin/items?category=c2&item=new');
    const panel = await screen.findByRole('dialog', { name: 'New item' });
    expect(within(panel).getByText('Save the item first, then add photos.')).toBeInTheDocument();
    expect(within(panel).getByRole('switch', { name: 'Visible to planners' })).not.toBeChecked();
    await user.type(within(panel).getByLabelText('Name'), 'Pedestal fan');
    await user.click(within(panel).getByRole('radio', { name: 'Set' }));
    await user.type(within(panel).getByLabelText('Indicative rate (optional)'), '1,500');
    await user.click(within(panel).getByRole('button', { name: 'Add item' }));

    expect(await screen.findByText('Item added. Add photos next.')).toBeInTheDocument();
    expect(backend.calls).toContainEqual({
      method: 'POST',
      path: '/inventory/items',
      body: {
        name: 'Pedestal fan',
        categoryId: 'c2',
        unit: 'set',
        specs: null,
        description: null,
        indicativeRate: 1500,
        visible: false,
      },
    });
    expect(await screen.findByRole('dialog', { name: 'Pedestal fan' })).toBeInTheDocument();
    expect(screen.getByText('0 of 5')).toBeInTheDocument();
    expect(router.state.location.search).toContain('item=i-');
  });

  it('asks for a name instead of saving a blank one', async () => {
    const user = userEvent.setup();
    const { backend } = start('/admin/items?category=c2&item=new');
    const panel = await screen.findByRole('dialog', { name: 'New item' });
    await user.click(within(panel).getByRole('button', { name: 'Add item' }));
    expect(await within(panel).findByText('Enter a name')).toBeInTheDocument();
    expect(backend.calls.filter((call) => call.method === 'POST')).toEqual([]);
  });

  it('saves only the fields that changed', async () => {
    const user = userEvent.setup();
    const { backend } = start('/admin/items?item=i1');
    const panel = await screen.findByRole('dialog', { name: 'Crystal chandelier' });
    const save = within(panel).getByRole('button', { name: 'Save item' });
    expect(save).toBeDisabled();
    const specs = within(panel).getByLabelText('Size or specs (optional)');
    await user.clear(specs);
    await user.type(specs, 'Ø 5 ft');
    await user.click(save);
    expect(await screen.findByText('Saved')).toBeInTheDocument();
    expect(backend.calls).toContainEqual({
      method: 'PATCH',
      path: '/inventory/items/i1',
      body: { specs: 'Ø 5 ft' },
    });
  });

  it('says why an item in an archived category stays hidden', async () => {
    start('/admin/items?item=i3');
    const panel = await screen.findByRole('dialog', { name: 'Old mirror' });
    expect(
      within(panel).getByText("Its category is archived, so planners don't see it."),
    ).toBeInTheDocument();
  });
});

describe('S16 photos (up to 5, the first is the cover)', () => {
  it('uploads a photo straight to storage, has it checked, then attaches it last', async () => {
    const user = userEvent.setup();
    const { backend } = start('/admin/items?item=i1');
    const panel = await screen.findByRole('dialog', { name: 'Crystal chandelier' });
    expect(within(panel).getByText('2 of 5')).toBeInTheDocument();
    expect(
      within(panel).getByRole('img', { name: 'Crystal chandelier, cover photo' }),
    ).toHaveAttribute('src', `${STORAGE}/p1.webp`);
    await user.upload(within(panel).getByLabelText('Photo files'), photo());
    expect(await within(panel).findByText('3 of 5')).toBeInTheDocument();
    expect(backend.calls.map((call) => `${call.method} ${call.path}`)).toEqual(
      expect.arrayContaining([
        'POST /inventory/items/i1/photos/uploads',
        expect.stringMatching(/^POST \/files\/f-\d+\/complete$/),
        'POST /inventory/items/i1/photos',
      ]),
    );
    // The resized WebP is what gets declared, not the camera original.
    expect(backend.calls).toContainEqual({
      method: 'POST',
      path: '/inventory/items/i1/photos/uploads',
      body: { contentType: 'image/webp', sizeBytes: 4 },
    });
  });

  it('refuses a file that is not a photo before uploading anything', async () => {
    const user = userEvent.setup({ applyAccept: false });
    const { backend } = start('/admin/items?item=i1');
    const panel = await screen.findByRole('dialog', { name: 'Crystal chandelier' });
    await user.upload(
      within(panel).getByLabelText('Photo files'),
      new File(['<svg/>'], 'logo.svg', { type: 'image/svg+xml' }),
    );
    expect(await within(panel).findByText(/Choose a JPG, PNG or WebP photo/)).toBeInTheDocument();
    expect(backend.calls.filter((call) => call.path.includes('/uploads'))).toEqual([]);
  });

  it('takes only what fits up to 5, and hides Add photo at 5', async () => {
    const user = userEvent.setup();
    const backend = createAdminServer();
    present(backend.items[0]).photos = ['p1', 'p2', 'p3', 'p4'];
    server.use(...backend.handlers);
    renderAt('/admin/items?item=i1', <ItemsPage />);
    const panel = await screen.findByRole('dialog', { name: 'Crystal chandelier' });
    await user.upload(within(panel).getByLabelText('Photo files'), [
      photo('a.jpg'),
      photo('b.jpg'),
    ]);
    expect(
      await within(panel).findByText(/Only 1 more photo fits, so the first 1 was added./),
    ).toBeInTheDocument();
    expect(await within(panel).findByText('5 of 5')).toBeInTheDocument();
    expect(within(panel).queryByRole('button', { name: 'Add photo' })).not.toBeInTheDocument();
    expect(backend.calls.filter((call) => call.path.endsWith('/photos/uploads'))).toHaveLength(1);
  });

  it('makes another photo the cover', async () => {
    const user = userEvent.setup();
    const { backend } = start('/admin/items?item=i1');
    const panel = await screen.findByRole('dialog', { name: 'Crystal chandelier' });
    await user.click(within(panel).getByRole('button', { name: 'Actions for photo 2' }));
    await user.click(screen.getByRole('menuitem', { name: 'Make cover' }));
    await waitFor(() => {
      expect(backend.calls).toContainEqual({
        method: 'PUT',
        path: '/inventory/items/i1/photos/order',
        body: { fileIds: ['p2', 'p1'] },
      });
    });
  });

  it('removes a photo with Undo, which puts it back where it was', async () => {
    // jsdom has no stylesheet, so the toast inherits the modal's pointer-events: none.
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const { backend } = start('/admin/items?item=i1');
    const panel = await screen.findByRole('dialog', { name: 'Crystal chandelier' });
    await user.click(within(panel).getByRole('button', { name: 'Actions for photo 1' }));
    await user.click(screen.getByRole('menuitem', { name: 'Remove' }));
    expect(await within(panel).findByText('1 of 5')).toBeInTheDocument();
    await user.click(await screen.findByRole('button', { name: 'Undo' }));
    expect(await within(panel).findByText('2 of 5')).toBeInTheDocument();
    // Using the toast didn't close the panel.
    expect(screen.getByRole('dialog', { name: 'Crystal chandelier' })).toBeInTheDocument();
    expect(backend.calls).toContainEqual({
      method: 'POST',
      path: '/inventory/items/i1/photos',
      body: { fileId: 'p1' },
    });
    expect(backend.calls).toContainEqual({
      method: 'PUT',
      path: '/inventory/items/i1/photos/order',
      body: { fileIds: ['p1', 'p2'] },
    });
  });
});
