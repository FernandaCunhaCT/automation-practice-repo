import { test as setup, expect } from '@playwright/test';
import path from 'node:path';

// Where the logged-in browser state is saved. playwright.config.ts points every
// browser project at this same path, so if you change it here, change it there too.
// The folder is in .gitignore, because the file holds a session cookie
// (a "you are logged in" ticket) that should not be committed.
const STANDARD_USER_STATE = path.join('playwright', '.auth', 'standard_user.json');

// This is not a normal test: it is a "setup" step. Playwright runs it ONCE, before
// all the other tests (see "dependencies" in playwright.config.ts).
setup('log in as standard_user', async ({ page }) => {
  // Log in through the real login page, exactly like a user would.
  await page.goto('/login');
  await page.getByLabel('Username').fill('standard_user');
  await page.getByLabel('Password', { exact: true }).fill('practice123');
  await page.getByRole('button', { name: 'Log in' }).click();

  // Wait until the dashboard shows, so we know the login really finished
  // and the session cookie has been set.
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Welcome, Sam Standard!');

  // Save the browser's cookies (and local storage) to a file.
  // Every other test starts with this file loaded, so it is already logged in.
  await page.context().storageState({ path: STANDARD_USER_STATE });
});
