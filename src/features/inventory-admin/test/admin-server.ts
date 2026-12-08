import { http, HttpResponse } from 'msw';

// An in-memory admin console backend for MSW (spec §16 S16), plus the storage bucket the
// browser PUTs photos to. It applies the same rules as the server where the UI depends on them.

export const API = 'http://api.test/api/v1/admin';
export const STORAGE = 'https://storage.test';

type Unit = 'piece' | 'set' | 'sq_ft' | 'running_ft';
type Category = { id: string; name: string; sortOrder: number; archivedAt: string | null };
type Item = {
  id: string;
  categoryId: string;
  name: string;
  description: string | null;
  specs: string | null;
  unit: Unit;
  indicativeRate: number | null;
  visible: boolean;
  sortOrder: number;
  photos: string[];
};
type Contact = {
  id: string;
  label: string;
  phone: string;
  whatsappNumber: string | null;
  sortOrder: number;
};

export type Recorded = { method: string; path: string; body: unknown };

type Options = {
  /** 403 on /me: a signed-in account that isn't an admin. */
  notAdmin?: boolean;
  empty?: boolean;
  failItems?: boolean;
  contacts?: Contact[];
};

const error = (status: number, message: string, code = 'VALIDATION_FAILED') =>
  HttpResponse.json({ error: { code, message } }, { status });

export function createAdminServer(options: Options = {}) {
  const calls: Recorded[] = [];
  let next = 0;
  const id = (prefix: string) => `${prefix}-${String((next += 1))}`;
  const categories: Category[] = options.empty
    ? []
    : [
        { id: 'c1', name: 'Chandeliers and Hanging Decor', sortOrder: 0, archivedAt: null },
        { id: 'c2', name: 'Lighting', sortOrder: 1, archivedAt: null },
        { id: 'c3', name: 'Old stock', sortOrder: 2, archivedAt: '2027-01-01T00:00:00.000Z' },
      ];
  const items: Item[] = options.empty
    ? []
    : [
        {
          id: 'i1',
          categoryId: 'c1',
          name: 'Crystal chandelier',
          description: null,
          specs: 'Ø 4 ft',
          unit: 'piece',
          indicativeRate: 1200,
          visible: true,
          sortOrder: 0,
          photos: ['p1', 'p2'],
        },
        {
          id: 'i2',
          categoryId: 'c1',
          name: 'Brass tiered chandelier',
          description: null,
          specs: 'Ø 3 ft',
          unit: 'piece',
          indicativeRate: null,
          visible: false,
          sortOrder: 1,
          photos: [],
        },
        {
          id: 'i3',
          categoryId: 'c3',
          name: 'Old mirror',
          description: null,
          specs: null,
          unit: 'set',
          indicativeRate: 500,
          visible: true,
          sortOrder: 0,
          photos: [],
        },
      ];
  const contacts: Contact[] = options.contacts ?? [];
  const files = new Set<string>();

  const record = async (request: Request) => {
    const text = await request.text();
    const body = text ? (JSON.parse(text) as Record<string, unknown>) : undefined;
    calls.push({
      method: request.method,
      path: new URL(request.url).pathname.replace('/api/v1/admin', ''),
      body,
    });
    return body ?? {};
  };
  const categoryOf = (item: Item) => categories.find((c) => c.id === item.categoryId);
  const itemDto = (item: Item) => {
    const category = categoryOf(item);
    return {
      ...item,
      categoryName: category?.name ?? '',
      plannerVisibility: category?.archivedAt
        ? 'category_archived'
        : item.visible
          ? 'shown'
          : 'hidden',
      photos: item.photos.map((fileId) => ({ fileId, url: `${STORAGE}/${fileId}.webp` })),
      updatedAt: '2027-02-14T10:00:00.000Z',
    };
  };
  const categoryDto = (category: Category) => {
    const inside = items.filter((item) => item.categoryId === category.id);
    return {
      ...category,
      itemCount: inside.length,
      shownCount: category.archivedAt ? 0 : inside.filter((item) => item.visible).length,
    };
  };
  const sorted = <T extends { sortOrder: number }>(list: T[]) =>
    [...list].sort((a, b) => a.sortOrder - b.sortOrder);
  const findItem = (itemId: string) => items.find((item) => item.id === itemId);
  const clash = (name: string, exceptId?: string) =>
    categories.find((c) => c.name.toLowerCase() === name.toLowerCase() && c.id !== exceptId);

  const handlers = [
    http.get(`${API}/me`, () =>
      options.notAdmin
        ? error(403, "This account doesn't have admin access.", 'FORBIDDEN')
        : HttpResponse.json({ data: { id: 'admin-1', name: 'Meena', email: 'meena@example.com' } }),
    ),

    // Categories
    http.get(`${API}/inventory/categories`, () =>
      HttpResponse.json({ data: sorted(categories).map(categoryDto) }),
    ),
    http.post(`${API}/inventory/categories`, async ({ request }) => {
      const body = await record(request);
      const name = String(body.name).trim();
      const existing = clash(name);
      if (existing) {
        return error(
          409,
          existing.archivedAt
            ? `A category named "${name}" is archived. Restore it instead.`
            : `A category named "${name}" already exists.`,
          'CONFLICT',
        );
      }
      const category = { id: id('c'), name, sortOrder: categories.length, archivedAt: null };
      categories.push(category);
      return HttpResponse.json({ data: categoryDto(category) }, { status: 201 });
    }),
    http.put(`${API}/inventory/categories/order`, async ({ request }) => {
      const body = (await record(request)) as { ids: string[] };
      body.ids.forEach((categoryId, index) => {
        const category = categories.find((c) => c.id === categoryId);
        if (category) category.sortOrder = index;
      });
      return new HttpResponse(null, { status: 204 });
    }),
    http.patch(`${API}/inventory/categories/:categoryId`, async ({ request, params }) => {
      const body = await record(request);
      const category = categories.find((c) => c.id === params.categoryId);
      if (!category) return error(404, 'Category not found', 'NOT_FOUND');
      if (typeof body.name === 'string') category.name = body.name.trim();
      if (body.archived === true) category.archivedAt = '2027-02-14T10:00:00.000Z';
      if (body.archived === false) category.archivedAt = null;
      return HttpResponse.json({ data: categoryDto(category) });
    }),
    http.delete(`${API}/inventory/categories/:categoryId`, async ({ request, params }) => {
      await record(request);
      const index = categories.findIndex((c) => c.id === params.categoryId);
      categories.splice(index, 1);
      return new HttpResponse(null, { status: 204 });
    }),
    http.put(`${API}/inventory/categories/:categoryId/items/order`, async ({ request }) => {
      const body = (await record(request)) as { ids: string[] };
      body.ids.forEach((itemId, index) => {
        const item = findItem(itemId);
        if (item) item.sortOrder = index;
      });
      return new HttpResponse(null, { status: 204 });
    }),

    // Items
    http.get(`${API}/inventory/items`, ({ request }) => {
      if (options.failItems) return error(500, 'down', 'INTERNAL');
      const url = new URL(request.url);
      const categoryId = url.searchParams.get('categoryId');
      const q = url.searchParams.get('q')?.toLowerCase();
      const list = items
        .filter((item) => !categoryId || item.categoryId === categoryId)
        .filter((item) => !q || item.name.toLowerCase().includes(q))
        .sort(
          (a, b) =>
            (categoryOf(a)?.sortOrder ?? 0) - (categoryOf(b)?.sortOrder ?? 0) ||
            a.sortOrder - b.sortOrder,
        )
        .map(itemDto)
        .filter((item) => {
          const visibility = url.searchParams.get('visibility');
          if (visibility === 'shown') return item.plannerVisibility === 'shown';
          if (visibility === 'hidden') return item.plannerVisibility !== 'shown';
          return true;
        });
      return HttpResponse.json({ data: list });
    }),
    http.get(`${API}/inventory/items/:itemId`, ({ params }) => {
      const item = findItem(String(params.itemId));
      return item
        ? HttpResponse.json({ data: itemDto(item) })
        : error(404, 'Item not found', 'NOT_FOUND');
    }),
    http.post(`${API}/inventory/items`, async ({ request }) => {
      const body = (await record(request)) as Omit<Item, 'id' | 'sortOrder' | 'photos'>;
      const item: Item = { ...body, id: id('i'), sortOrder: items.length, photos: [] };
      items.push(item);
      return HttpResponse.json({ data: itemDto(item) }, { status: 201 });
    }),
    http.patch(`${API}/inventory/items/:itemId`, async ({ request, params }) => {
      const body = await record(request);
      const item = findItem(String(params.itemId));
      if (!item) return error(404, 'Item not found', 'NOT_FOUND');
      Object.assign(item, body);
      return HttpResponse.json({ data: itemDto(item) });
    }),
    http.delete(`${API}/inventory/items/:itemId`, async ({ request, params }) => {
      await record(request);
      items.splice(
        items.findIndex((item) => item.id === params.itemId),
        1,
      );
      return new HttpResponse(null, { status: 204 });
    }),

    // Photos
    http.post(`${API}/inventory/items/:itemId/photos/uploads`, async ({ request, params }) => {
      await record(request);
      const item = findItem(String(params.itemId));
      if (item && item.photos.length >= 5) {
        return error(422, 'An item can have up to 5 photos. Remove one to add another.');
      }
      const fileId = id('f');
      return HttpResponse.json(
        {
          data: {
            fileId,
            uploadUrl: `${STORAGE}/upload/${fileId}`,
            method: 'PUT',
            headers: { 'Content-Type': 'image/webp' },
            expiresAt: '2027-02-14T10:05:00.000Z',
          },
        },
        { status: 201 },
      );
    }),
    http.put(`${STORAGE}/upload/:fileId`, ({ params }) => {
      files.add(String(params.fileId));
      return new HttpResponse(null, { status: 200 });
    }),
    http.post(`${API}/files/:fileId/complete`, async ({ request, params }) => {
      await record(request);
      const fileId = String(params.fileId);
      if (!files.has(fileId)) return error(422, 'The upload did not finish. Try again.');
      return HttpResponse.json({
        data: {
          id: fileId,
          url: `${STORAGE}/${fileId}.webp`,
          contentType: 'image/webp',
          sizeBytes: 1000,
        },
      });
    }),
    http.post(`${API}/inventory/items/:itemId/photos`, async ({ request, params }) => {
      const body = (await record(request)) as { fileId: string };
      const item = findItem(String(params.itemId));
      if (!item) return error(404, 'Item not found', 'NOT_FOUND');
      if (!item.photos.includes(body.fileId)) item.photos.push(body.fileId);
      return HttpResponse.json({ data: itemDto(item) }, { status: 201 });
    }),
    http.put(`${API}/inventory/items/:itemId/photos/order`, async ({ request, params }) => {
      const body = (await record(request)) as { fileIds: string[] };
      const item = findItem(String(params.itemId));
      if (!item) return error(404, 'Item not found', 'NOT_FOUND');
      item.photos = [...body.fileIds];
      return HttpResponse.json({ data: itemDto(item) });
    }),
    http.delete(`${API}/inventory/items/:itemId/photos/:fileId`, async ({ request, params }) => {
      await record(request);
      const item = findItem(String(params.itemId));
      if (!item) return error(404, 'Item not found', 'NOT_FOUND');
      item.photos = item.photos.filter((fileId) => fileId !== params.fileId);
      return HttpResponse.json({ data: itemDto(item) });
    }),

    // Contacts
    http.get(`${API}/contacts`, () => HttpResponse.json({ data: sorted(contacts) })),
    http.post(`${API}/contacts`, async ({ request }) => {
      const body = (await record(request)) as Omit<Contact, 'id' | 'sortOrder'>;
      const contact = {
        id: id('k'),
        label: body.label,
        phone: body.phone,
        whatsappNumber: body.whatsappNumber === '' ? null : (body.whatsappNumber ?? null),
        sortOrder: contacts.length,
      };
      contacts.push(contact);
      return HttpResponse.json({ data: contact }, { status: 201 });
    }),
    http.put(`${API}/contacts/order`, async ({ request }) => {
      const body = (await record(request)) as { ids: string[] };
      body.ids.forEach((contactId, index) => {
        const contact = contacts.find((c) => c.id === contactId);
        if (contact) contact.sortOrder = index;
      });
      return new HttpResponse(null, { status: 204 });
    }),
    http.patch(`${API}/contacts/:contactId`, async ({ request, params }) => {
      const body = await record(request);
      const contact = contacts.find((c) => c.id === params.contactId);
      if (!contact) return error(404, 'Contact not found', 'NOT_FOUND');
      Object.assign(contact, body, {
        whatsappNumber:
          body.whatsappNumber === ''
            ? null
            : ((body.whatsappNumber as string | undefined) ?? contact.whatsappNumber),
      });
      return HttpResponse.json({ data: contact });
    }),
    http.delete(`${API}/contacts/:contactId`, async ({ request, params }) => {
      await record(request);
      contacts.splice(
        contacts.findIndex((c) => c.id === params.contactId),
        1,
      );
      return new HttpResponse(null, { status: 204 });
    }),
  ];

  return { calls, handlers, items, categories, contacts };
}

/** The element a test is sure exists (instead of a non-null assertion). */
export function present<T>(value: T | undefined): T {
  if (value === undefined) throw new Error('Expected a value');
  return value;
}
