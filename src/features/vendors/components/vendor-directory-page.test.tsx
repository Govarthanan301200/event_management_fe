import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { renderVendors } from '../test/render';
import { createVendorsServer } from '../test/vendors-server';

// The Supabase session is the auth boundary, not the network: every HTTP call still goes through MSW.
vi.mock('@/features/auth/api/supabase', () => ({
  getAccessToken: () => Promise.resolve('test-token'),
}));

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

function start(path = '/vendors', options: { empty?: boolean } = {}) {
  const backend = createVendorsServer(options);
  server.use(...backend.handlers);
  const { router } = renderVendors(path);
  return { backend, router };
}

const tiles = () => screen.getByRole('list', { name: 'Categories' });
const strip = () => screen.getByRole('navigation', { name: 'Switch category' });
/** The vendor names on the cards, in order. */
const cards = async () => {
  const list = await screen.findByRole('list', { name: 'Vendors' });
  return Array.from(list.children).map(
    (card) => within(card as HTMLElement).getAllByRole('link')[0]?.textContent,
  );
};
const card = async (name: string) => {
  const item = (await screen.findByRole('link', { name })).closest('li');
  if (!item) throw new Error(`card for ${name} not found`);
  return item;
};

describe('S3 vendor directory (vendors redesign 2026-12-13)', () => {
  it('opens on category tiles with vendor counts, initials and top services', async () => {
    start();
    const grid = await screen.findByRole('list', { name: 'Categories' });
    expect(
      screen.getByText(/^2 vendors\. A vendor shows under every category/),
    ).toBeInTheDocument();
    expect(
      within(grid).getByRole('button', { name: /^All vendors\s*2 vendors/ }),
    ).toBeInTheDocument();

    const entertainment = within(grid).getByRole('button', { name: /^Entertainment/ });
    expect(entertainment).toHaveTextContent('2 vendors');
    // Equal counts keep catalogue order; Nadaswaram has no vendor, so it isn't counted.
    expect(entertainment).toHaveTextContent('DJ / VDJ, Singers / Performers +1 more');
    expect(within(entertainment).getByText('BR')).toBeInTheDocument();
    expect(within(entertainment).getByText('SL')).toBeInTheDocument();

    // Its only service is archived: no vendors yet, and the tile says how to fill it.
    const tech = within(grid).getByRole('button', { name: /^Technicals and Special Effects/ });
    expect(tech).toHaveTextContent('No vendors yet');
    expect(tech).toHaveTextContent('Add a vendor who offers these services');

    expect(screen.getByRole('button', { name: 'Archived vendors (1)' })).toBeInTheDocument();
    // The tiles need no vendor list.
    expect(screen.queryByRole('list', { name: 'Vendors' })).not.toBeInTheDocument();
  });

  it('opens every vendor as cards with contact, use and one-tap Call and WhatsApp', async () => {
    const user = userEvent.setup();
    start();
    await user.click(await screen.findByRole('button', { name: /^All vendors/ }));
    expect(await screen.findByRole('heading', { name: 'All vendors' })).toBeInTheDocument();
    expect(await cards()).toEqual(['Beat Republic', 'Sruthi Laya Band']);
    expect(within(strip()).getByRole('button', { name: 'All vendors, 2 vendors' })).toHaveAttribute(
      'aria-current',
      'page',
    );

    const beat = within(await card('Beat Republic'));
    expect(beat.getByText('Arjun S · Chennai')).toBeInTheDocument();
    expect(beat.getByText('Used in 6 events')).toBeInTheDocument();
    expect(beat.getByRole('link', { name: 'Call Beat Republic, +91 98400 12345' })).toHaveAttribute(
      'href',
      'tel:+919840012345',
    );
    expect(
      beat.getByRole('link', { name: 'WhatsApp Beat Republic (opens in a new tab)' }),
    ).toHaveAttribute('href', expect.stringContaining('wa.me/919840012345'));
    expect(within(await card('Sruthi Laya Band')).getByText('Not used yet')).toBeInTheDocument();
  });

  it('shows a vendor under every category its services belong to (spec §9)', async () => {
    const user = userEvent.setup();
    start();
    await user.click(
      within(await screen.findByRole('list', { name: 'Categories' })).getByRole('button', {
        name: /^Photography and Videography/,
      }),
    );
    expect(
      await screen.findByRole('heading', { name: 'Photography and Videography' }),
    ).toBeInTheDocument();
    expect(await cards()).toEqual(['Sruthi Laya Band']);

    await user.click(within(strip()).getByRole('button', { name: 'Entertainment, 2 vendors' }));
    await screen.findByRole('heading', { name: 'Entertainment' });
    expect(await screen.findByRole('link', { name: 'Beat Republic' })).toBeInTheDocument();
    expect(await cards()).toEqual(['Beat Republic', 'Sruthi Laya Band']);

    await user.click(screen.getByRole('button', { name: 'All categories' }));
    expect(await screen.findByRole('list', { name: 'Categories' })).toBeInTheDocument();
  });

  it('Back from a list returns to the tiles', async () => {
    const user = userEvent.setup();
    const { router } = start();
    await user.click(
      within(await screen.findByRole('list', { name: 'Categories' })).getByRole('button', {
        name: /^Entertainment/,
      }),
    );
    await screen.findByRole('heading', { name: 'Entertainment' });
    // The strip replaces the entry, so one Back still lands on the tiles.
    await user.click(within(strip()).getByRole('button', { name: /^Photography/ }));
    await screen.findByRole('heading', { name: 'Photography and Videography' });
    await router.navigate(-1);
    expect(await screen.findByRole('list', { name: 'Categories' })).toBeInTheDocument();
    expect(tiles()).toBeInTheDocument();
  });

  it('the service filter shows only vendors offering that service, with counts', async () => {
    const user = userEvent.setup();
    start('/vendors?category=c-ent');
    await screen.findByRole('list', { name: 'Vendors' });
    const chips = screen.getByRole('radiogroup', { name: 'Filter by service' });
    // Services without vendors (Nadaswaram) don't get a chip.
    expect(
      within(chips)
        .getAllByRole('radio')
        .map((chip) => chip.getAttribute('aria-label')),
    ).toEqual([
      'All, 2 vendors',
      'DJ / VDJ, 1 vendor',
      'Singers / Performers, 1 vendor',
      'Emcee / Host, 1 vendor',
    ]);

    await user.click(within(chips).getByRole('radio', { name: /singers/i }));
    await waitFor(() => {
      expect(screen.queryByRole('link', { name: 'Beat Republic' })).not.toBeInTheDocument();
    });
    expect(await cards()).toEqual(['Sruthi Laya Band']);
  });

  it('puts the browsed category’s service tags first on each card', async () => {
    start('/vendors?category=c-photo');
    const tags = within(await card('Sruthi Laya Band')).getByRole('list', { name: 'Services' });
    expect(
      within(tags)
        .getAllByRole('listitem')
        .map((item) => item.textContent),
    ).toEqual(['Candid Photography', 'Singers / Performers']);
  });

  it('searching from the tiles looks through every vendor, after a short pause', async () => {
    const user = userEvent.setup();
    const { backend } = start();
    await screen.findByRole('list', { name: 'Categories' });
    await user.type(screen.getByRole('searchbox', { name: 'Search vendors' }), 'madurai');
    expect(
      await screen.findByRole('heading', { name: 'Vendors matching “madurai”' }),
    ).toBeInTheDocument();
    expect(await cards()).toEqual(['Sruthi Laya Band']);
    // Debounced: one request for the search, not one per keystroke.
    const searches = backend.calls.filter(
      (call) => call.method === 'GET' && call.path === '/vendors',
    );
    expect(searches).toHaveLength(1);
  });

  it('a search still in its pause never undoes leaving a list', async () => {
    const user = userEvent.setup();
    const { router } = start('/vendors?category=c-ent');
    await screen.findByRole('list', { name: 'Vendors' });
    await user.type(screen.getByRole('searchbox', { name: 'Search vendors' }), 'madurai');
    // Within the pause: the search lands on the tiles, not back on Entertainment.
    await user.click(screen.getByRole('button', { name: 'All categories' }));
    expect(
      await screen.findByRole('heading', { name: 'Vendors matching “madurai”' }),
    ).toBeInTheDocument();
    expect(router.state.location.search).toBe('?q=madurai');
  });

  it('a search with no match offers Clear search, which returns to the tiles', async () => {
    const user = userEvent.setup();
    start('/vendors?q=zzz');
    const heading = await screen.findByRole('heading', { name: 'No vendors match “zzz”' });
    const emptyState = heading.parentElement;
    if (!emptyState) throw new Error('empty state not found');
    await user.click(within(emptyState).getByRole('button', { name: 'Clear search' }));
    expect(await screen.findByRole('list', { name: 'Categories' })).toBeInTheDocument();
    expect(screen.getByRole('searchbox', { name: 'Search vendors' })).toHaveValue('');
  });

  it('an empty service filter offers to add a vendor with that service', async () => {
    start('/vendors?category=c-ent&service=s-nada');
    expect(
      await screen.findByRole('heading', { name: 'No vendors offer Nadaswaram yet' }),
    ).toBeInTheDocument();
    expect(
      screen.getAllByRole('link', { name: 'Add vendor' }).map((link) => link.getAttribute('href')),
    ).toContain('/vendors/new?service=s-nada');
  });

  it('lists archived vendors separately', async () => {
    const user = userEvent.setup();
    start();
    await user.click(await screen.findByRole('button', { name: 'Archived vendors (1)' }));
    expect(await screen.findByRole('link', { name: 'Old Sound Co' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Archived vendors' })).toBeInTheDocument();
  });

  it('invites the first vendor when there are none', async () => {
    start('/vendors', { empty: true });
    expect(
      await screen.findByRole('heading', { name: 'Add your first vendor' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Add vendor' })).toHaveAttribute(
      'href',
      '/vendors/new',
    );
  });
});
