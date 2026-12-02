import { defineConfig, devices } from '@playwright/test';

const PORT = Number(process.env.PORT) || 4400;
const BASE_URL = `http://localhost:${PORT}`;

// Playwright settings. Docs: https://playwright.dev/docs/test-configuration
export default defineConfig({
  testDir: './tests',
  // The site keeps its data in memory and tests share it, so run one test at a time.
  // This keeps results predictable while learning.
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: BASE_URL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  // Starts the site automatically before the tests (or reuses it if it is already running).
  webServer: {
    command: 'npm start',
    url: `${BASE_URL}/login`,
    reuseExistingServer: true,
    timeout: 30_000,
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
  ],
});
