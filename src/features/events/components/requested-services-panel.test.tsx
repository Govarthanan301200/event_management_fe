import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { describe, expect, it } from 'vitest';
import { eventDetailSchema, type EventDetail } from '../api/events.schema';
import { RequestedServicesPanel } from './requested-services-panel';

const event = (requestedServices: EventDetail['requestedServices']): EventDetail =>
  eventDetailSchema.parse({
    id: 'e1',
    name: 'Lakshmi wedding',
    clientName: 'Lakshmi',
    status: 'requested',
    formSubmittedAt: '2027-01-10T10:00:00.000Z',
    createdAt: '2027-01-01T10:00:00.000Z',
    firstFunctionDate: null,
    lastFunctionDate: null,
    functionCount: 0,
    clientPhone: '+91 90000 12345',
    clientEmail: null,
    overallBudget: null,
    formToken: 'token',
    formLocked: false,
    requestedServices,
    functions: [],
    openTasks: 0,
  });

const request = (
  serviceName: string,
  categoryName: string,
  planned = false,
  clientNote: string | null = null,
) => ({
  serviceId: `s-${serviceName.toLowerCase().replace(/\W+/g, '-')}`,
  serviceName,
  categoryName,
  clientNote,
  planned,
});

function renderPanel(detail: EventDetail) {
  const router = createMemoryRouter(
    [
      { path: '/events/:eventId', element: <RequestedServicesPanel event={detail} /> },
      { path: '/events/:eventId/plan', element: <p>Plan page</p> },
    ],
    { initialEntries: ['/events/e1'] },
  );
  render(<RouterProvider router={router} />);
  return { router };
}

const requests = [
  request('Venue Booking', 'Venue and Accommodation', true),
  request('Accommodation', 'Venue and Accommodation'),
  request('Candid Photography', 'Photography and Videography', true),
  request('Traditional Photography', 'Photography and Videography', true),
  request(
    'Hospitality Desk',
    'Hospitality, Logistics and Event Management',
    false,
    'Two desks, please',
  ),
];

describe('S6 Requested by client, grouped by category (2026-11-29)', () => {
  it('shows one collapsible section per category, in catalogue order, with a planned count', () => {
    renderPanel(event(requests));
    expect(
      screen.getByRole('heading', { level: 2, name: 'Requested by client (5)' }),
    ).toBeInTheDocument();
    const triggers = screen.getAllByRole('button');
    expect(triggers.map((trigger) => trigger.textContent)).toEqual([
      'Venue and Accommodation1 of 2 planned',
      'Photography and Videography✓ 2 of 2 planned',
      'Hospitality, Logistics and Event Management0 of 1 planned',
    ]);
  });

  it('opens categories with something to plan and closes fully planned ones', () => {
    renderPanel(event(requests));
    const [venue, photo, hospitality] = screen.getAllByRole('button');
    expect(venue).toHaveAttribute('aria-expanded', 'true');
    expect(photo).toHaveAttribute('aria-expanded', 'false');
    expect(hospitality).toHaveAttribute('aria-expanded', 'true');
    expect(screen.queryByText('Candid Photography')).not.toBeInTheDocument();
    expect(screen.getByText('Two desks, please')).toBeInTheDocument();
  });

  it('opens a closed category to show its planned services', async () => {
    const user = userEvent.setup();
    renderPanel(event(requests));
    await user.click(screen.getByRole('button', { name: /Photography and Videography/ }));
    const photo = screen.getByRole('region', { name: /Photography and Videography/ });
    expect(within(photo).getAllByText('✓ Planned')).toHaveLength(2);
    expect(within(photo).getByText('Candid Photography')).toBeInTheDocument();
  });

  it('keeps Add to plan on each unplanned service, opening the plan with it chosen', async () => {
    const user = userEvent.setup();
    const { router } = renderPanel(event(requests));
    const venue = screen.getByRole('region', { name: /Venue and Accommodation/ });
    expect(within(venue).getByText('✓ Planned')).toBeInTheDocument();
    expect(within(venue).getByText('○ Not planned')).toBeInTheDocument();
    await user.click(within(venue).getByRole('link', { name: 'Add Accommodation to plan' }));
    expect(router.state.location.pathname).toBe('/events/e1/plan');
    expect(router.state.location.search).toBe('?add=s-accommodation');
  });

  it('invites sending the form link when nothing is requested yet', () => {
    renderPanel(event([]));
    expect(
      screen.getByRole('heading', { level: 2, name: 'Requested by client' }),
    ).toBeInTheDocument();
    expect(screen.getByText(/Send Lakshmi the form link/)).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});
