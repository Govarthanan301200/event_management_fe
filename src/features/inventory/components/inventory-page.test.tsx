import { onlineManager } from '@tanstack/react-query';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { renderAt } from '@/features/catalogue/test/render';
import type { InventoryContact } from '../api/inventory.schema';
import { createInventoryServer, item } from '../test/inventory-server';
import { InventoryPage } from './inventory-page';

vi.mock('@/features/auth/api/supabase', () => ({
  getAccessToken: () => Promise.resolve('test-token'),
}));

const server = setupServer();
beforeAll(() => {
  server.listen({ onUnhandledFrame: 'error' });
});
afterEach(() => {
  server.resetHandlers();
  onlineManager.setOnline(true);
  vi.restoreAllMocks();
});

/** jsdom's matchMedia (test setup) never matches: a phone. This makes it 640px and up. */
function wideScreen() {
  const phone = window.matchMedia.bind(window);
  vi.spyOn(window, 'matchMedia').mockImplementation((query) =>
    Object.defineProperty(phone(query), 'matches', { value: true }),
  );
}
afterAll(() => {
  server.close();
});

const chennai: InventoryContact = {
  id: 'k1',
  label: 'Chennai desk',
  phone: '98400 12345',
  whatsappNumber: null,
};
const madurai: InventoryContact = {
  id: 'k2',
  label: 'Madurai desk',
  phone: '94430 55555',
  whatsappNumber: '+91 94430 66666',
};

const chandelier = item('crystal', {
  name: 'Crystal chandelier',
  specs: 'Ø 4 ft',
  indicativeRate: 1200,
  description: 'Hand-cut crystal, warm white bulbs.',
  photos: [{ url: 'https://files.test/1.webp' }, { url: 'https://files.test/2.webp' }],
});
const ring = item('ring', { name: 'Floral hanging ring', specs: 'Ø 6 ft', unit: 'set' });
const shed = item('shed', {
  name: 'AC German hangar',
  categoryId: 'sheds',
  categoryName: 'Sheds and Tents',
  unit: 'sq_ft',
});

const priyaArjun = {
  id: 'e1',
  name: 'Priya & Arjun',
  status: 'planning' as const,
  functions: [
    {
      id: 'f1',
      name: 'Muhurtham',
      date: '2099-02-14',
      venueName: 'Leela Palace',
      venueAddress: null,
    },
  ],
};
const ananyaRohan = {
  id: 'e2',
  name: 'Ananya & Rohan',
  status: 'requested' as const,
  functions: [
    { id: 'f2', name: 'Sangeet', date: '2099-03-01', venueName: null, venueAddress: 'ECR Lawn' },
    {
      id: 'f3',
      name: 'Reception',
      date: '2099-03-02',
      venueName: 'Taj Coromandel',
      venueAddress: null,
    },
  ],
};

function start(options: Parameters<typeof createInventoryServer>[0] = {}, path = '/inventory') {
  const backend = createInventoryServer({
    items: [chandelier, ring, shed],
    contacts: [chennai],
    events: [ananyaRohan, priyaArjun],
    ...options,
  });
  server.use(...backend.handlers);
  const { router } = renderAt(path, <InventoryPage />);
  return { backend, router };
}

async function openEnquire(name: string) {
  const user = userEvent.setup();
  await user.click(await screen.findByRole('button', { name: `Enquire about ${name}` }));
  const panel = await screen.findByRole('dialog', { name: name });
  return { user, panel };
}

const messageIn = (panel: HTMLElement) =>
  within(panel).getByRole('region', { name: 'Message' }).querySelector('p')?.textContent;

const whatsApp = (panel: HTMLElement, label = 'Chennai desk') =>
  within(panel).getByRole('link', { name: `WhatsApp ${label}` });

/** The text a wa.me link pre-fills. */
const prefilled = (link: HTMLElement) =>
  new URL(link.getAttribute('href') ?? '').searchParams.get('text');

async function choose(
  user: ReturnType<typeof userEvent.setup>,
  field: HTMLElement,
  option: string,
) {
  await user.click(field);
  await user.click(await screen.findByRole('option', { name: option }));
}

describe('S15 catalogue (spec §16)', () => {
  it('shows each card’s name, specs and unit, and the rate only when set', async () => {
    start();
    const grid = await screen.findByRole('list', { name: 'Items' });
    const cards = within(grid).getAllByRole('listitem');
    expect(cards).toHaveLength(3);
    expect(within(grid).getByText('Ø 4 ft · piece')).toBeInTheDocument();
    expect(within(grid).getByText('₹1,200 / piece · indicative')).toBeInTheDocument();
    expect(within(grid).getByText('Ø 6 ft · set')).toBeInTheDocument();
    expect(within(grid).getAllByText(/indicative/)).toHaveLength(1);
  });

  it('invites a later visit when the inventory has nothing yet', async () => {
    start({ items: [], categories: [{ id: 'sheds', name: 'Sheds', itemCount: 0 }] });
    expect(
      await screen.findByRole('heading', { name: 'Nothing in the inventory yet' }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('group', { name: 'Categories' })).not.toBeInTheDocument();
  });

  it('filters by category chip and keeps the chip in the URL', async () => {
    const user = userEvent.setup();
    const { backend, router } = start();
    const chips = await screen.findByRole('group', { name: 'Categories' });
    expect(within(chips).getByRole('button', { name: 'All 3' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await user.click(within(chips).getByRole('button', { name: 'Sheds and Tents 1' }));
    await waitFor(() => {
      expect(screen.queryByText('Crystal chandelier')).not.toBeInTheDocument();
    });
    expect(screen.getByText('AC German hangar')).toBeInTheDocument();
    expect(router.state.location.search).toBe('?category=sheds');
    expect(backend.requests).toContain('?categoryId=sheds');
    expect(within(chips).getByRole('button', { name: 'Sheds and Tents 1' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  const twelve = Array.from({ length: 12 }, (_, i) => ({
    id: `c${String(i + 1)}`,
    name: `Category ${String(i + 1)}`,
    itemCount: 2,
  }));

  it('from 640px shows a handful of chips, then "+N more", keeping the chosen one in view', async () => {
    const user = userEvent.setup();
    wideScreen();
    start({ categories: twelve }, '/inventory?category=c10');
    const chips = await screen.findByRole('group', { name: 'Categories' });
    expect(within(chips).getByRole('button', { name: 'Category 10 2' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(within(chips).queryByRole('button', { name: /Category 7 / })).not.toBeInTheDocument();
    await user.click(within(chips).getByRole('button', { name: '+6 more' }));
    expect(within(chips).getByRole('button', { name: 'Category 7 2' })).toBeInTheDocument();
    expect(within(chips).getByRole('button', { name: 'Show fewer' })).toBeInTheDocument();
  });

  it('on a phone puts every chip in one sideways row, with no "+N more"', async () => {
    start({ categories: twelve });
    const chips = await screen.findByRole('group', { name: 'Categories' });
    expect(within(chips).getAllByRole('button')).toHaveLength(13);
    expect(within(chips).queryByRole('button', { name: /more$/ })).not.toBeInTheDocument();
  });

  it('searches on the server, and offers to clear a search that finds nothing', async () => {
    const user = userEvent.setup();
    const { backend } = start();
    await screen.findByText('Crystal chandelier');
    await user.type(screen.getByLabelText('Search items'), 'mirror{Enter}');
    const heading = await screen.findByRole('heading', { name: 'No items match “mirror”' });
    expect(backend.requests).toContain('?q=mirror');
    // The empty state's own Clear search (the search box has one too).
    const empty = heading.parentElement ?? document.body;
    await user.click(within(empty).getByRole('button', { name: 'Clear search' }));
    expect(await screen.findByText('Crystal chandelier')).toBeInTheDocument();
  });

  it('loads the next page with Load more', async () => {
    const user = userEvent.setup();
    start({ pageSize: 2 });
    const grid = await screen.findByRole('list', { name: 'Items' });
    expect(within(grid).getAllByRole('listitem')).toHaveLength(2);
    await user.click(screen.getByRole('button', { name: 'Load more' }));
    await waitFor(() => {
      expect(within(grid).getAllByRole('listitem')).toHaveLength(3);
    });
    expect(screen.queryByRole('button', { name: 'Load more' })).not.toBeInTheDocument();
  });

  it('offers Try again when the inventory can’t load', async () => {
    start({ failShell: true });
    expect(await screen.findByText("⚠ Couldn't load the inventory.")).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
  });

  it('says it needs a connection when opened offline', async () => {
    onlineManager.setOnline(false);
    start();
    expect(await screen.findByRole('heading', { name: "You're offline" })).toBeInTheDocument();
    expect(screen.getByText(/needs a connection to load/)).toBeInTheDocument();
  });

  it('keeps the loaded items and Call working when the connection drops', async () => {
    start();
    await screen.findByText('Crystal chandelier');
    onlineManager.setOnline(false);
    expect(
      await screen.findByText('Offline · showing the items already loaded. Call still works.'),
    ).toBeInTheDocument();
    const { panel } = await openEnquire('Crystal chandelier');
    expect(within(panel).getByRole('link', { name: 'Call Chennai desk' })).toHaveAttribute(
      'href',
      'tel:9840012345',
    );
  });
});

describe('S15 Enquire (spec §16 steps 2–4)', () => {
  it('shows the item’s photos and details, and the message with no event', async () => {
    start();
    const { panel } = await openEnquire('Crystal chandelier');
    expect(
      within(panel).getByRole('img', { name: 'Crystal chandelier, 2 of 2' }),
    ).toBeInTheDocument();
    expect(within(panel).getByText('Hand-cut crystal, warm white bulbs.')).toBeInTheDocument();
    expect(within(panel).getByLabelText('Quantity')).toHaveValue('1');
    expect(messageIn(panel)).toBe('Is Crystal chandelier × 1 available?\n— Meera, Shubh Weddings');
  });

  it('calls the first contact and opens WhatsApp with the pre-filled message', async () => {
    start();
    const { user, panel } = await openEnquire('Crystal chandelier');
    await user.clear(within(panel).getByLabelText('Quantity'));
    await user.type(within(panel).getByLabelText('Quantity'), '6');
    expect(within(panel).getByText('To Chennai desk')).toBeInTheDocument();
    expect(within(panel).getByRole('link', { name: 'Call Chennai desk' })).toHaveAttribute(
      'href',
      'tel:9840012345',
    );
    const link = whatsApp(panel);
    expect(link.getAttribute('href')).toMatch(/^https:\/\/wa\.me\/919840012345\?text=/);
    expect(prefilled(link)).toBe('Is Crystal chandelier × 6 available?\n— Meera, Shubh Weddings');
  });

  it('pre-fills the date and venue from an event’s only function (acceptance criterion)', async () => {
    start();
    const { user, panel } = await openEnquire('Crystal chandelier');
    const eventField = within(panel).getByLabelText('Event (optional)');
    await user.click(eventField);
    // Open events, soonest first.
    const options = await screen.findAllByRole('option');
    expect(options.map((option) => option.textContent)).toEqual([
      'No event',
      'Priya & Arjun · 14 Feb 2099',
      'Ananya & Rohan · 1 Mar 2099',
    ]);
    await user.click(screen.getByRole('option', { name: 'Priya & Arjun · 14 Feb 2099' }));

    expect(await within(panel).findByText('Muhurtham · 14 Feb 2099')).toBeInTheDocument();
    expect(within(panel).getByLabelText('Date')).toHaveValue('2099-02-14');
    expect(within(panel).getByLabelText('Venue')).toHaveValue('Leela Palace');
    expect(prefilled(whatsApp(panel))).toBe(
      'Is Crystal chandelier × 1 available on 14 Feb 2099 for Leela Palace?\n— Meera, Shubh Weddings',
    );

    // The pre-fill stays editable.
    await user.clear(within(panel).getByLabelText('Venue'));
    await user.type(within(panel).getByLabelText('Venue'), 'Lawn B');
    expect(messageIn(panel)).toBe(
      'Is Crystal chandelier × 1 available on 14 Feb 2099 for Lawn B?\n— Meera, Shubh Weddings',
    );
  });

  it('asks for the function when the event has several, then fills from it', async () => {
    start();
    const { user, panel } = await openEnquire('Floral hanging ring');
    await choose(
      user,
      within(panel).getByLabelText('Event (optional)'),
      'Ananya & Rohan · 1 Mar 2099',
    );
    const fnField = await within(panel).findByLabelText('Function');
    expect(within(panel).getByLabelText('Date')).toHaveValue('');
    await choose(user, fnField, 'Sangeet · 1 Mar 2099');
    expect(within(panel).getByLabelText('Venue')).toHaveValue('ECR Lawn');
    expect(messageIn(panel)).toBe(
      'Is Floral hanging ring × 1 set available on 1 Mar 2099 for ECR Lawn?\n— Meera, Shubh Weddings',
    );
  });

  it('refuses a quantity that isn’t a whole number, and holds WhatsApp back', async () => {
    start();
    const { user, panel } = await openEnquire('AC German hangar');
    const quantity = within(panel).getByLabelText('Quantity');
    await user.clear(quantity);
    await user.type(quantity, '2.5');
    expect(within(panel).getByText('Enter a whole number, 1 or more.')).toBeInTheDocument();
    expect(quantity).toHaveAttribute('aria-invalid', 'true');
    expect(within(panel).getByRole('button', { name: 'WhatsApp' })).toBeDisabled();
    expect(within(panel).getByRole('link', { name: 'Call Chennai desk' })).toBeInTheDocument();

    await user.clear(quantity);
    await user.type(quantity, '400');
    expect(messageIn(panel)).toBe(
      'Is AC German hangar × 400 sq ft available?\n— Meera, Shubh Weddings',
    );
  });

  it('lets the planner pick another contact, messaging its WhatsApp number', async () => {
    start({ contacts: [chennai, madurai] });
    const { user, panel } = await openEnquire('Crystal chandelier');
    await choose(user, within(panel).getByLabelText('Contact'), 'Madurai desk');
    expect(within(panel).getByRole('link', { name: 'Call Madurai desk' })).toHaveAttribute(
      'href',
      'tel:9443055555',
    );
    expect(whatsApp(panel, 'Madurai desk').getAttribute('href')).toMatch(
      /^https:\/\/wa\.me\/919443066666\?/,
    );
  });

  it('has no contact picker with one contact', async () => {
    start();
    const { panel } = await openEnquire('Crystal chandelier');
    expect(within(panel).queryByLabelText('Contact')).not.toBeInTheDocument();
  });

  it('disables Call and WhatsApp, and says why, when no contact is set up', async () => {
    start({ contacts: [] });
    const { panel } = await openEnquire('Crystal chandelier');
    expect(within(panel).getByText('No inventory contact is set up yet.')).toBeInTheDocument();
    expect(within(panel).getByRole('button', { name: 'Call' })).toBeDisabled();
    expect(within(panel).getByRole('button', { name: 'WhatsApp' })).toBeDisabled();
  });

  it('says so when there are no upcoming events to pick', async () => {
    start({ events: [{ ...priyaArjun, status: 'completed' }] });
    const { panel } = await openEnquire('Crystal chandelier');
    expect(
      await within(panel).findByText('No upcoming events. Type a date and venue instead.'),
    ).toBeInTheDocument();
    expect(within(panel).getByLabelText('Event (optional)')).toBeDisabled();
  });
});
