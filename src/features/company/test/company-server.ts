import { http, HttpResponse } from 'msw';

// An in-memory Company profile backend for MSW, plus the storage bucket the browser PUTs to.

export const API = 'http://api.test/api/v1';
export const STORAGE = 'https://storage.test';

export type Recorded = {
  method: string;
  path: string;
  body: unknown;
  headers?: Record<string, string>;
};

type Options = {
  logo?: boolean;
  /** Error returned by the named step, e.g. { complete: [422, "That file isn't a PNG, JPG or WebP image."] }. */
  fail?: Partial<Record<'uploads' | 'put' | 'complete' | 'load', [number, string, string?]>>;
};

export function createCompanyServer(options: Options = {}) {
  const calls: Recorded[] = [];
  let fileCount = 0;
  const company = {
    id: 'company-1',
    name: 'Shubh Aarambh Events',
    logo: options.logo ? { fileId: 'file-old', url: `${STORAGE}/file-old.png` } : null,
  } as { id: string; name: string; logo: { fileId: string | null; url: string } | null };

  const record = async (request: Request) => {
    const text = await request.text();
    const body = text ? (JSON.parse(text) as Record<string, unknown>) : undefined;
    calls.push({
      method: request.method,
      path: new URL(request.url).pathname.replace('/api/v1', ''),
      body,
    });
    return body ?? {};
  };
  const failure = (step: keyof NonNullable<Options['fail']>) => {
    const fail = options.fail?.[step];
    return fail
      ? HttpResponse.json(
          { error: { code: fail[2] ?? 'VALIDATION_FAILED', message: fail[1] } },
          { status: fail[0] },
        )
      : null;
  };

  const handlers = [
    http.get(`${API}/company`, () => failure('load') ?? HttpResponse.json({ data: company })),
    http.patch(`${API}/company`, async ({ request }) => {
      const body = await record(request);
      company.name = String(body.name).trim();
      return HttpResponse.json({ data: company });
    }),
    http.post(`${API}/files/uploads`, async ({ request }) => {
      await record(request);
      const stopped = failure('uploads');
      if (stopped) return stopped;
      fileCount += 1;
      const fileId = `file-${fileCount}`;
      return HttpResponse.json(
        {
          data: {
            fileId,
            uploadUrl: `${STORAGE}/${fileId}.png?X-Amz-Signature=sig`,
            method: 'PUT',
            headers: { 'Content-Type': 'image/png' },
            expiresAt: '2027-02-14T10:05:00.000Z',
          },
        },
        { status: 201 },
      );
    }),
    http.put(`${STORAGE}/:key`, async ({ request }) => {
      const bytes = (await request.arrayBuffer()).byteLength;
      calls.push({
        method: 'PUT',
        path: `storage/${new URL(request.url).pathname.slice(1)}`,
        body: { bytes },
        headers: { 'content-type': request.headers.get('content-type') ?? '' },
      });
      const stopped = options.fail?.put;
      return stopped
        ? new HttpResponse(null, { status: stopped[0] })
        : new HttpResponse(null, { status: 200 });
    }),
    http.post(`${API}/files/:fileId/complete`, async ({ request, params }) => {
      await record(request);
      const stopped = failure('complete');
      if (stopped) return stopped;
      const id = String(params.fileId);
      return HttpResponse.json({
        data: { id, url: `${STORAGE}/${id}.png`, contentType: 'image/png', sizeBytes: 8 },
      });
    }),
    http.put(`${API}/company/logo`, async ({ request }) => {
      const body = await record(request);
      const fileId = String(body.fileId);
      company.logo = { fileId, url: `${STORAGE}/${fileId}.png` };
      return HttpResponse.json({ data: company });
    }),
    http.delete(`${API}/company/logo`, async ({ request }) => {
      await record(request);
      company.logo = null;
      return HttpResponse.json({ data: company });
    }),
  ];
  return { handlers, calls, company };
}

/** A real PNG signature, so the file is what it claims to be. */
export function pngFile(name = 'logo.png', bytes = 8) {
  const data = new Uint8Array(bytes);
  data.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].slice(0, bytes));
  return new File([data], name, { type: 'image/png' });
}
