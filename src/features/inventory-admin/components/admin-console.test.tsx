import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { setupServer } from 'msw/node';
import { createMemoryRouter, Navigate, RouterProvider } from 'react-router';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createAdminServer, present } from '../test/admin-server';
import { AdminLayout } from './admin-layout';
import { AdminRoot } from './admin-root';
import { AdminSignInPage } from './admin-sign-in-page';
import { CategoriesPage } from './categories-page';
import { ItemsPage } from './items-page';
import { RequireAdmin } from './require-admin';

const session = { current: null as { access_token: string } | null };
const listeners = new Set<(event: string, value: unknown) => void>();
const signInAdmin = vi.fn((_email: string, _password: string) => Promise.resolve());
// Like Supabase: signing out tells every listener.
const signOutAdmin = vi.fn(() => {
  session.current = null;
  for (const listener of listeners) listener('SIGNED_OUT', null);
  return Promise.resolve();
});
vi.mock('../api/admin-auth', () => ({
  adminAuth: () => ({
    auth: {
      onAuthStateChange: (callback: (event: string, value: unknown) => void) => {
        listeners.add(callback);
        callback('INITIAL_SESSION', session.current);
        return {
          data: {
            subscription: {
              unsubscribe: () => {
                listeners.delete(callback);
              },
            },
          },
        };
      },
    },
  }),
  getAdminAccessToken: () => Promise.resolve('admin-token'),
  signInAdmin: (email: string, password: string) => signInAdmin(email, password),
  signOutAdmin: () => signOutAdmin(),
}));
// The planner session must never be touched by the console.
const plannerSignIn = vi.fn(() => Promise.resolve());
vi.mock('@/features/auth/api/supabase', () => ({
  signInWithPassword: () => plannerSignIn(),
  signInErrorMessage: () => 'error',
}));

const server = setupServer();
beforeAll(() => {
  server.listen({ onUnhandledFrame: 'error' });
});
beforeEach(() => {
  session.current = null;
  vi.clearAllMocks();
});
afterEach(() => {
  server.resetHandlers();
});
afterAll(() => {
  server.close();
});

function start(path: string, options: Parameters<typeof createAdminServer>[0] = {}) {
  server.use(...createAdminServer(options).handlers);
  const router = createMemoryRouter(
    [
      {
        path: '/admin',
        element: <AdminRoot />,
        children: [
          { path: 'sign-in', element: <AdminSignInPage /> },
          {
            element: <RequireAdmin />,
            children: [
              {
                element: <AdminLayout />,
                children: [
                  { index: true, element: <Navigate to="/admin/items" replace /> },
                  { path: 'items', element: <ItemsPage /> },
                  { path: 'categories', element: <CategoriesPage /> },
                ],
              },
            ],
          },
        ],
      },
    ],
    { initialEntries: [path] },
  );
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
  return router;
}

describe('S16 admin console: its own login and menu (spec §16)', () => {
  it('sends a signed-out visitor to the admin sign-in', async () => {
    const router = start('/admin/items');
    expect(await screen.findByRole('heading', { name: 'Inventory admin' })).toBeInTheDocument();
    expect(screen.getByText('Sign in with your admin account.')).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/admin/sign-in');
    // Email and password only: no emailed link (decision 2026-11-29).
    expect(screen.queryByRole('button', { name: /sign-in link/ })).not.toBeInTheDocument();
  });

  it('signs in through the admin session, never the planner one', async () => {
    const user = userEvent.setup();
    start('/admin/sign-in');
    await user.type(await screen.findByLabelText('Email'), 'meena@example.com');
    await user.type(screen.getByLabelText('Password'), 'secret');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));
    await waitFor(() => {
      expect(signInAdmin).toHaveBeenCalledWith('meena@example.com', 'secret');
    });
    expect(plannerSignIn).not.toHaveBeenCalled();
  });

  it('shows an admin the console menu, opening on Inventory items', async () => {
    session.current = { access_token: 'admin-token' };
    const router = start('/admin');
    const nav = await screen.findByRole('navigation', { name: 'Admin' });
    expect(
      within(nav)
        .getAllByRole('link')
        .map((link) => link.textContent),
    ).toEqual(['Inventory items', 'Categories', 'Admin contacts']);
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Inventory items' }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/admin/items');
  });

  it('tells a signed-in account that isn’t an admin, and lets it sign out', async () => {
    const user = userEvent.setup();
    session.current = { access_token: 'planner-token' };
    const router = start('/admin/items', { notAdmin: true });
    expect(await screen.findByText(/This account doesn't have admin access\./)).toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: 'Admin' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Sign out' }));
    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/admin/sign-in');
    });
    expect(signOutAdmin).toHaveBeenCalled();
  });

  it('signs out of the admin session from the sidebar', async () => {
    const user = userEvent.setup();
    session.current = { access_token: 'admin-token' };
    const router = start('/admin/categories');
    await screen.findByRole('heading', { level: 1, name: 'Categories' });
    await user.click(present(screen.getAllByRole('button', { name: 'Sign out' })[0]));
    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/admin/sign-in');
    });
    expect(signOutAdmin).toHaveBeenCalledTimes(1);
  });
});
