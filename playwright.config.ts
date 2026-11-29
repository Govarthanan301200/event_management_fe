import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig, devices } from '@playwright/test';

/**
 * The e2e run owns its whole stack, on the TEST Supabase project only (HANDOFF step 1):
 * - the FE on port 5174 (`vite --mode e2e` reads .env.e2e);
 * - the backend on port 8001 (`npm run dev:e2e` reads Backend/.env.test and refuses the live
 *   database).
 * It never reuses the dev servers on 5173 and 8000, which point at live data.
 * Without .env.e2e only the signed-out checks run, against the FE alone.
 */
const envFile = resolve(import.meta.dirname, '.env.e2e');
if (existsSync(envFile)) process.loadEnvFile(envFile);

const configured = Boolean(process.env.E2E_PLANNER_EMAIL && process.env.E2E_PLANNER_PASSWORD);
const backendDir = resolve(import.meta.dirname, process.env.E2E_BACKEND_DIR ?? '../Backend');
if (configured) {
  // Vite lets process env win over its files, so the e2e FE can't fall back to FE/.env (live).
  process.env.VITE_API_URL ??= 'http://localhost:8001';
  for (const key of ['VITE_SUPABASE_URL', 'VITE_SUPABASE_PUBLISHABLE_KEY']) {
    if (!process.env[key])
      throw new Error(`${key} is missing from .env.e2e (the TEST project's value).`);
  }
}
const apiUrl = process.env.VITE_API_URL ?? 'http://localhost:8001';
if (configured && new URL(apiUrl).port !== '8001') {
  throw new Error('VITE_API_URL in .env.e2e must be the e2e backend, http://localhost:8001.');
}

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  reporter: 'html',
  ...(configured ? { globalSetup: './e2e/global-setup.ts' } : {}),
  use: {
    baseURL: 'http://localhost:5174',
    trace: 'on-first-retry',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: [
    ...(configured
      ? [
          {
            command: 'npm run dev:e2e',
            cwd: backendDir,
            url: `${apiUrl}/health/live`,
            reuseExistingServer: false,
            timeout: 60_000,
          },
        ]
      : []),
    {
      command: 'npx vite --mode e2e --port 5174 --strictPort',
      url: 'http://localhost:5174',
      reuseExistingServer: false,
    },
  ],
});
