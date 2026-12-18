import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: 1,
  // In CI, list names each test as it runs: html alone prints nothing between
  // "Running N tests" and the summary, so a hung run cannot say where it hung.
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'html',
  // Enforced by the runner's main process, so it still ends a run whose worker
  // is blocked and cannot fire its own test timeout.
  globalTimeout: process.env.CI ? 15 * 60_000 : 0,
  timeout: 60_000,
  use: {
    // Without this, a click on an element something else is covering retries
    // FOREVER — Playwright's default action timeout is 0. A transient overlay
    // then reads as a frozen test that only the test timeout ends, which hides
    // the real fault behind tens of minutes of silence.
    actionTimeout: 15_000,
    baseURL: process.env.E2E_BASE_URL || 'http://localhost:4000',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
      testIgnore: /docs-screenshots/,
    },
    // Documentation screenshots — not a test, so never part of the default run.
    // `npm run docs:screenshots` (needs the local stack + the Lycée Iris fixture).
    {
      name: 'docs',
      testMatch: /docs-screenshots/,
      retries: 0,
      use: { ...devices['Desktop Chrome'], screenshot: 'off', trace: 'off', video: 'off' },
    },
  ],
});
