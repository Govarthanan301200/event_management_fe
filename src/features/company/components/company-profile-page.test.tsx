import { onlineManager } from '@tanstack/react-query';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { renderAt } from '@/features/catalogue/test/render';
import { createCompanyServer, pngFile, STORAGE } from '../test/company-server';
import { CompanyProfilePage } from './company-profile-page';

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
});
afterAll(() => {
  server.close();
});

function start(options: Parameters<typeof createCompanyServer>[0] = {}) {
  const backend = createCompanyServer(options);
  server.use(...backend.handlers);
  renderAt('/company', <CompanyProfilePage />);
  return backend;
}

const fileInput = () => screen.getByLabelText<HTMLInputElement>('Logo file');

describe('Company profile (spec §3 Settings)', () => {
  it('shows the name, the gold monogram with no logo, and the S1 preview', async () => {
    start();
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Company profile' }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Company name')).toHaveValue('Shubh Aarambh Events');
    expect(screen.getAllByText('SA')).toHaveLength(2); // the tile and the preview
    expect(screen.getByText('Plan your wedding')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Save name' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Upload logo' })).toBeEnabled();
    expect(screen.queryByRole('button', { name: 'Remove' })).not.toBeInTheDocument();
  });

  it('saves a changed name, trimmed, and the preview follows', async () => {
    const user = userEvent.setup();
    const backend = start();
    const input = await screen.findByLabelText('Company name');
    await user.clear(input);
    await user.type(input, '  Utsav Weddings ');
    await user.click(screen.getByRole('button', { name: 'Save name' }));

    expect(await screen.findByText('Saved')).toBeInTheDocument();
    expect(backend.calls).toContainEqual({
      method: 'PATCH',
      path: '/company',
      body: { name: 'Utsav Weddings' },
    });
    expect(input).toHaveValue('Utsav Weddings');
    expect(screen.getByText('Utsav Weddings', { selector: 'span' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Save name' })).toBeDisabled();
  });

  it('asks for a name instead of saving a blank one', async () => {
    const user = userEvent.setup();
    const backend = start();
    const input = await screen.findByLabelText('Company name');
    await user.clear(input);
    await user.type(input, '   ');
    await user.click(screen.getByRole('button', { name: 'Save name' }));
    expect(await screen.findByText('Enter your company name')).toBeInTheDocument();
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(backend.calls.filter((call) => call.method === 'PATCH')).toEqual([]);
  });

  it('uploads a logo straight to storage, has the server check it, then shows it', async () => {
    const user = userEvent.setup();
    const backend = start();
    await screen.findByRole('button', { name: 'Upload logo' });
    await user.upload(fileInput(), pngFile());

    expect(await screen.findByText('Logo updated')).toBeInTheDocument();
    expect(backend.calls.map((call) => `${call.method} ${call.path}`)).toEqual([
      'POST /files/uploads',
      'PUT storage/file-1.png',
      'POST /files/file-1/complete',
      'PUT /company/logo',
    ]);
    expect(backend.calls[0]?.body).toEqual({
      use: 'company_logo',
      contentType: 'image/png',
      sizeBytes: 8,
    });
    expect(backend.calls[1]).toMatchObject({
      body: { bytes: 8 },
      headers: { 'content-type': 'image/png' },
    });
    expect(backend.calls[3]?.body).toEqual({ fileId: 'file-1' });
    expect(screen.getByRole('img', { name: 'Shubh Aarambh Events logo' })).toHaveAttribute(
      'src',
      `${STORAGE}/file-1.png`,
    );
    expect(screen.getByRole('button', { name: 'Replace logo' })).toBeInTheDocument();
  });

  it('refuses a wrong type or an oversize file in the browser, before any upload', async () => {
    const user = userEvent.setup({ applyAccept: false });
    const backend = start();
    await screen.findByRole('button', { name: 'Upload logo' });

    await user.upload(fileInput(), new File(['<svg/>'], 'logo.svg', { type: 'image/svg+xml' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Choose a PNG, JPG or WebP image.');

    await user.upload(fileInput(), pngFile('big.png', 3 * 1024 * 1024));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'That file is 3 MB. Logos can be up to 2 MB.',
    );
    expect(backend.calls).toEqual([]);
  });

  it("shows the server's refusal when the uploaded bytes aren't an image", async () => {
    const user = userEvent.setup();
    const backend = start({
      fail: { complete: [422, "That file isn't a PNG, JPG or WebP image."] },
    });
    await screen.findByRole('button', { name: 'Upload logo' });
    await user.upload(fileInput(), pngFile());
    expect(await screen.findByRole('alert')).toHaveTextContent(
      "That file isn't a PNG, JPG or WebP image.",
    );
    expect(backend.calls.some((call) => call.path === '/company/logo')).toBe(false);
    expect(screen.getByRole('button', { name: 'Upload logo' })).toBeEnabled();
  });

  it('says so when the storage PUT fails, and when uploads are not set up', async () => {
    const user = userEvent.setup();
    start({ fail: { put: [403, 'Forbidden'] } });
    await screen.findByRole('button', { name: 'Upload logo' });
    await user.upload(fileInput(), pngFile());
    expect(await screen.findByRole('alert')).toHaveTextContent(
      "The logo didn't upload. Try again.",
    );
  });

  it('explains a 503 from storage that is not set up yet', async () => {
    const user = userEvent.setup();
    start({ fail: { uploads: [503, "File uploads aren't set up yet.", 'STORAGE_UNAVAILABLE'] } });
    await screen.findByRole('button', { name: 'Upload logo' });
    await user.upload(fileInput(), pngFile());
    expect(await screen.findByRole('alert')).toHaveTextContent(
      "Logo uploads aren't set up yet. Try again later.",
    );
  });

  it('removes the logo with Undo, which brings the same file back', async () => {
    const user = userEvent.setup();
    const backend = start({ logo: true });
    await user.click(await screen.findByRole('button', { name: 'Remove' }));
    expect(await screen.findByText('Logo removed')).toBeInTheDocument();
    expect(screen.queryByRole('img', { name: /logo/ })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Undo' }));
    expect(await screen.findByRole('img', { name: 'Shubh Aarambh Events logo' })).toHaveAttribute(
      'src',
      `${STORAGE}/file-old.png`,
    );
    expect(backend.calls.map((call) => `${call.method} ${call.path}`)).toEqual([
      'DELETE /company/logo',
      'PUT /company/logo',
    ]);
    expect(backend.calls[1]?.body).toEqual({ fileId: 'file-old' });
  });

  it('holds every change while offline', async () => {
    start({ logo: true });
    await screen.findByRole('button', { name: 'Remove' });
    onlineManager.setOnline(false);
    expect(
      await screen.findByText("You're offline. Reconnect to change your profile."),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Replace logo' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Remove' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Save name' })).toBeDisabled();
  });

  it('offers Try again when the profile does not load', async () => {
    start({ fail: { load: [500, 'Boom'] } });
    expect(await screen.findByRole('alert')).toHaveTextContent(
      "Couldn't load your company profile.",
    );
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
    });
  });
});
