import { defineConfig, devices } from '@playwright/test';
import path from 'node:path';

const PORT = Number(process.env.PORT) || 4400;
const BASE_URL = `http://localhost:${PORT}`;

// The file tests/auth.setup.ts saves after logging in once as standard_user.
const STANDARD_USER_STATE = path.join('playwright', '.auth', 'standard_user.json');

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
    // 1. "setup" runs only files ending in .setup.ts. It logs in once and saves the
    //    logged-in state to STANDARD_USER_STATE.
    { name: 'setup', testMatch: /.*\.setup\.ts/ },

    // 2. The browser projects wait for "setup" to pass (dependencies), then start every
    //    test with the saved state loaded (storageState), so tests begin already logged in.
    //    A test file can opt out with test.use({ storageState: { cookies: [], origins: [] } }).
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'], storageState: STANDARD_USER_STATE },
      dependencies: ['setup'],
    },
    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'], storageState: STANDARD_USER_STATE },
      dependencies: ['setup'],
    },
    {
      name: 'webkit',
      use: { ...devices['Desktop Safari'], storageState: STANDARD_USER_STATE },
      dependencies: ['setup'],
    },
  ],
});
