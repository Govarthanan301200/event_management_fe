import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { PlannerLayout } from './planner-layout';

vi.mock('@/features/auth', () => ({ signOut: () => Promise.resolve() }));
vi.mock('@/features/auth/api/supabase', () => ({ getAccessToken: () => Promise.resolve('t') }));

// Not an admin unless a test says so: the server answers 403 (decision 2026-12-08).
const notAnAdmin = http.get('http://api.test/api/v1/admin/me', () =>
  HttpResponse.json(
    { error: { code: 'FORBIDDEN', message: "This account doesn't have admin access." } },
    { status: 403 },
  ),
);
const anAdmin = http.get('http://api.test/api/v1/admin/me', () =>
  HttpResponse.json({ data: { id: 'a1', name: 'Meera', email: 'meera@example.test' } }),
);

// The tab bar's overdue count reads Today's agenda: one task overdue at 16:45 IST.
const server = setupServer(
  notAnAdmin,
  http.get('http://api.test/api/v1/agenda', () =>
    HttpResponse.json({
      data: {
        timeZone: 'Asia/Kolkata',
        today: '2099-02-14',
        from: '2099-02-14',
        to: '2099-02-15',
        functions: [],
        tasks: [
          {
            id: 't1',
            eventId: 'e1',
            eventName: 'Ananya & Rohan',
            eventFunctionId: null,
            functionName: null,
            serviceLineId: null,
            serviceName: null,
            vendor: null,
            title: 'Stage decor complete',
            dueDate: '2099-02-14',
            dueTime: '16:30',
            remindBeforeMin: 15,
            status: 'pending',
            issueNote: null,
            completedAt: null,
            kind: 'day_of',
          },
        ],
      },
    }),
  ),
);
beforeAll(() => {
  server.listen({ onUnhandledFrame: 'error' });
});
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2099-02-14T11:15:00Z'));
});
afterEach(() => {
  vi.useRealTimers();
  server.resetHandlers();
});
afterAll(() => {
  server.close();
});

function renderAt(path: string) {
  const router = createMemoryRouter(
    [{ element: <PlannerLayout />, children: [{ path: '*', element: <p>Page</p> }] }],
    { initialEntries: [path] },
  );
  render(
    <QueryClientProvider client={new QueryClient()}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
}

describe('planner sidebar (spec §3, decisions 2026-11-24 and 2026-11-26)', () => {
  it('lists Dashboard first, then Events, Today, Upcoming, Vendors, Services and Inventory, marking the current one', () => {
    renderAt('/vendors/v-1');
    const nav = screen.getByRole('navigation', { name: 'Main' });
    expect(
      within(nav)
        .getAllByRole('link')
        .map((link) => link.textContent),
    ).toEqual(['Dashboard', 'Events', 'Today', 'Upcoming', 'Vendors', 'Services', 'Inventory']);
    expect(within(nav).getByRole('link', { name: 'Vendors' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(within(nav).getByRole('link', { name: 'Events' })).not.toHaveAttribute('aria-current');
  });

  it('links Dashboard to /dashboard', () => {
    renderAt('/dashboard');
    const nav = screen.getByRole('navigation', { name: 'Main' });
    expect(within(nav).getByRole('link', { name: 'Dashboard' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(screen.getByRole('button', { name: 'Sign out' })).toBeInTheDocument();
  });

  it('puts Inventory right after Services, linked to /inventory (Module 10, decision 2026-11-29)', () => {
    renderAt('/inventory');
    const nav = screen.getByRole('navigation', { name: 'Main' });
    const inventory = within(nav).getByRole('link', { name: 'Inventory' });
    expect(inventory).toHaveAttribute('href', '/inventory');
    expect(inventory).toHaveAttribute('aria-current', 'page');
    expect(within(nav).getByRole('link', { name: 'Services' }).nextElementSibling).toBe(inventory);
  });

  it('hides the admin console from planners who aren’t admins', async () => {
    renderAt('/inventory');
    const account = screen.getByRole('navigation', { name: 'Account' });
    // Wait for the server's answer, then check nothing appeared.
    await screen.findByRole('link', { name: 'Today, 1 overdue' });
    expect(within(account).queryByRole('link', { name: 'Admin console' })).not.toBeInTheDocument();
  });

  it('links an admin to the console, above Company profile (user request 2026-12-08)', async () => {
    server.use(anAdmin);
    renderAt('/inventory');
    const account = screen.getByRole('navigation', { name: 'Account' });
    const link = await within(account).findByRole('link', { name: 'Admin console' });
    expect(link).toHaveAttribute('href', '/admin');
    expect(link.nextElementSibling).toBe(
      within(account).getByRole('link', { name: 'Company profile' }),
    );
    const main = screen.getByRole('navigation', { name: 'Main' });
    expect(within(main).queryByRole('link', { name: 'Admin console' })).not.toBeInTheDocument();
  });

  it('puts Company profile just above Sign out, apart from the main sections (2026-11-29)', () => {
    renderAt('/company');
    const account = screen.getByRole('navigation', { name: 'Account' });
    const link = within(account).getByRole('link', { name: 'Company profile' });
    const signOut = within(account).getByRole('button', { name: 'Sign out' });
    // Company profile comes first, directly above Sign out.
    expect(link.compareDocumentPosition(signOut) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(link.nextElementSibling).toBe(signOut);
    expect(within(account).getByRole('link', { name: 'Company profile' })).toHaveAttribute(
      'href',
      '/company',
    );
    expect(within(account).getByRole('link', { name: 'Company profile' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    const main = screen.getByRole('navigation', { name: 'Main' });
    expect(within(main).queryByRole('link', { name: 'Company profile' })).not.toBeInTheDocument();
    expect(within(main).getByRole('link', { name: 'Services' })).not.toHaveAttribute(
      'aria-current',
    );
  });
});

describe('phone tab bar (spec §3 mobile app, decision 2026-11-26)', () => {
  it('has Today · Upcoming · Events, marks the current tab, and counts overdue on Today', async () => {
    renderAt('/upcoming');
    const bar = screen.getByRole('navigation', { name: 'Day of' });
    expect(
      within(bar)
        .getAllByRole('link')
        .map((link) => link.getAttribute('href')),
    ).toEqual(['/today', '/upcoming', '/events']);
    expect(within(bar).getByRole('link', { name: /Upcoming/ })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(await within(bar).findByRole('link', { name: 'Today, 1 overdue' })).toBeInTheDocument();
  });

  it('keeps Dashboard, Vendors, Services, Inventory, Company profile and Sign out in the phone top bar menu', async () => {
    renderAt('/today');
    vi.useRealTimers(); // user-event waits on real timers
    await userEvent.setup().click(screen.getByRole('button', { name: 'More' }));
    const menu = await screen.findByRole('menu');
    expect(
      within(menu)
        .getAllByRole('menuitem')
        .map((item) => item.textContent),
    ).toEqual(['Dashboard', 'Vendors', 'Services', 'Inventory', 'Company profile', 'Sign out']);
    expect(within(menu).getByRole('menuitem', { name: 'Inventory' })).toHaveAttribute(
      'href',
      '/inventory',
    );
    expect(within(menu).getByRole('menuitem', { name: 'Company profile' })).toHaveAttribute(
      'href',
      '/company',
    );
    expect(within(menu).getByRole('menuitem', { name: 'Dashboard' })).toHaveAttribute(
      'href',
      '/dashboard',
    );
  });

  it('adds Admin console above Company profile in the phone menu for an admin', async () => {
    server.use(anAdmin);
    renderAt('/today');
    vi.useRealTimers(); // user-event waits on real timers
    await screen.findByRole('link', { name: 'Admin console' }); // the sidebar copy: access known
    await userEvent.setup().click(screen.getByRole('button', { name: 'More' }));
    const menu = await screen.findByRole('menu');
    expect(
      within(menu)
        .getAllByRole('menuitem')
        .map((item) => item.textContent),
    ).toEqual([
      'Dashboard',
      'Vendors',
      'Services',
      'Inventory',
      'Admin console',
      'Company profile',
      'Sign out',
    ]);
    expect(within(menu).getByRole('menuitem', { name: 'Admin console' })).toHaveAttribute(
      'href',
      '/admin',
    );
  });
});
