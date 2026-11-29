import { render, screen, within } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { describe, expect, it } from 'vitest';
import { SettingsLayout } from './settings-layout';

function renderAt(path: string) {
  const router = createMemoryRouter(
    [{ path: '/settings', element: <SettingsLayout />, children: [{ path: '*', element: null }] }],
    { initialEntries: [path] },
  );
  render(<RouterProvider router={router} />);
}

describe('Services (spec §3 Settings, labelled Services in the UI)', () => {
  it('has the catalogue and function types tabs; Company profile moved to the sidebar (2026-11-29)', () => {
    renderAt('/settings/function-types');
    expect(screen.getByRole('heading', { level: 1, name: 'Services' })).toBeInTheDocument();
    const tabs = within(screen.getByRole('navigation', { name: 'Services sections' })).getAllByRole(
      'link',
    );
    expect(tabs.map((tab) => [tab.textContent, tab.getAttribute('href')])).toEqual([
      ['Service catalogue', '/settings/catalogue'],
      ['Function types', '/settings/function-types'],
    ]);
    expect(screen.getByRole('link', { name: 'Function types' })).toHaveAttribute(
      'aria-current',
      'page',
    );
  });
});
