import { http, HttpResponse } from 'msw';
import type { InventoryContact, InventoryItem, InventoryShell } from '../api/inventory.schema';

const API = 'http://api.test/api/v1';

type FakeEvent = {
  id: string;
  name: string;
  status: 'created' | 'requested' | 'planning' | 'completed' | 'cancelled';
  functions: {
    id: string;
    name: string;
    date: string;
    venueName: string | null;
    venueAddress: string | null;
  }[];
};

type Options = {
  categories?: InventoryShell['categories'];
  contacts?: InventoryContact[];
  items?: InventoryItem[];
  events?: FakeEvent[];
  pageSize?: number;
  failShell?: boolean;
};

export const sender = { plannerName: 'Meera', companyName: 'Shubh Weddings' };

export function item(id: string, change: Partial<InventoryItem> = {}): InventoryItem {
  return {
    id,
    categoryId: 'chandeliers',
    categoryName: 'Chandeliers',
    name: id,
    description: null,
    specs: null,
    unit: 'piece',
    indicativeRate: null,
    photos: [],
    ...change,
  };
}

/**
 * An in-memory S15 backend: the shell, the item list (category, ignored-case search, cursor
 * pages) and the open events Enquire reads. `requests` records each item list query string.
 */
export function createInventoryServer(options: Options = {}) {
  const items = options.items ?? [];
  const pageSize = options.pageSize ?? 48;
  const requests: string[] = [];
  const categories =
    options.categories ??
    [...new Map(items.map((i) => [i.categoryId, i.categoryName])).entries()].map(([id, name]) => ({
      id,
      name,
      itemCount: items.filter((i) => i.categoryId === id).length,
    }));
  const events = options.events ?? [];

  const handlers = [
    http.get(`${API}/inventory`, () =>
      options.failShell === true
        ? HttpResponse.json({ error: { code: 'INTERNAL', message: 'Boom' } }, { status: 500 })
        : HttpResponse.json({
            data: { categories, contacts: options.contacts ?? [], sender },
          }),
    ),
    http.get(`${API}/inventory/items`, ({ request }) => {
      const url = new URL(request.url);
      requests.push(url.search);
      const categoryId = url.searchParams.get('categoryId');
      const q = url.searchParams.get('q')?.toLowerCase();
      const cursor = url.searchParams.get('cursor');
      const matching = items.filter(
        (i) =>
          (categoryId === null || i.categoryId === categoryId) &&
          (q === undefined || i.name.toLowerCase().includes(q)),
      );
      const start = cursor === null ? 0 : matching.findIndex((i) => i.id === cursor) + 1;
      const page = matching.slice(start, start + pageSize);
      const more = start + pageSize < matching.length;
      return HttpResponse.json({
        data: page,
        nextCursor: more ? (page[page.length - 1]?.id ?? null) : null,
      });
    }),
    http.get(`${API}/events`, () =>
      HttpResponse.json({
        data: events.map((event) => ({
          id: event.id,
          name: event.name,
          clientName: 'Priya',
          status: event.status,
          formSubmittedAt: null,
          createdAt: '2099-01-01T00:00:00Z',
          firstFunctionDate: event.functions[0]?.date ?? null,
          lastFunctionDate: event.functions[event.functions.length - 1]?.date ?? null,
          functionCount: event.functions.length,
        })),
        nextCursor: null,
      }),
    ),
    http.get(`${API}/events/:eventId`, ({ params }) => {
      const event = events.find((e) => e.id === params.eventId);
      if (!event) {
        return HttpResponse.json({ error: { code: 'NOT_FOUND', message: 'No' } }, { status: 404 });
      }
      return HttpResponse.json({
        data: {
          id: event.id,
          name: event.name,
          clientName: 'Priya',
          status: event.status,
          formSubmittedAt: null,
          createdAt: '2099-01-01T00:00:00Z',
          firstFunctionDate: event.functions[0]?.date ?? null,
          lastFunctionDate: event.functions[event.functions.length - 1]?.date ?? null,
          functionCount: event.functions.length,
          clientPhone: '98400 00000',
          clientEmail: null,
          overallBudget: null,
          formToken: 't',
          formLocked: false,
          requestedServices: [],
          openTasks: 0,
          functions: event.functions.map((fn, index) => ({
            id: fn.id,
            functionTypeId: 'type',
            customName: null,
            name: fn.name,
            functionTypeArchived: false,
            date: fn.date,
            startTime: '18:30',
            endTime: null,
            venueName: fn.venueName,
            venueAddress: fn.venueAddress,
            guestCount: 400,
            sortOrder: index,
          })),
        },
      });
    }),
  ];
  return { handlers, requests };
}
