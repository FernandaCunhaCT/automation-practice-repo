import { test, expect } from '@playwright/test';

// Runs before every test in this file, so each test starts on a fresh login page.
test.beforeEach(async ({ page }) => {
  await page.goto('/login');
});

test('standard_user can log in and sees a welcome message', async ({ page }) => {
  // Find the fields by their visible labels, like a real person would.
  await page.getByLabel('Username').fill('standard_user');
  // exact: true, because the "Show password" button also has "password" in its label.
  await page.getByLabel('Password', { exact: true }).fill('practice123');

  // Click the button a user would click to log in.
  await page.getByRole('button', { name: 'Log in' }).click();

  // The dashboard heading is filled in after the page loads, so expect() keeps
  // checking for a few seconds until the text shows up (no manual waiting needed).
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Welcome, Sam Standard!');
});

test('shows an error when the username is empty', async ({ page }) => {
  // Leave Username empty on purpose and only fill in the password.
  await page.getByLabel('Password', { exact: true }).fill('practice123');
  await page.getByRole('button', { name: 'Log in' }).click();

  // The error box has role="alert", which is how screen readers announce errors.
  await expect(page.getByRole('alert')).toHaveText('Username is required.');
});

test('shows an error when the password is empty', async ({ page }) => {
  // Fill in the username but leave Password empty on purpose.
  await page.getByLabel('Username').fill('standard_user');
  await page.getByRole('button', { name: 'Log in' }).click();

  await expect(page.getByRole('alert')).toHaveText('Password is required.');
});

test('shows an error when the password is wrong', async ({ page }) => {
  await page.getByLabel('Username').fill('standard_user');
  await page.getByLabel('Password', { exact: true }).fill('wrong-password');
  await page.getByRole('button', { name: 'Log in' }).click();

  // The site does not say which part was wrong. That is safer: it doesn't tell
  // an attacker whether the username exists.
  await expect(page.getByRole('alert')).toHaveText('Invalid username or password.');
});

test('shows an error when the user is locked out', async ({ page }) => {
  // locked_user has the right password, but the account is blocked.
  await page.getByLabel('Username').fill('locked_user');
  await page.getByLabel('Password', { exact: true }).fill('practice123');
  await page.getByRole('button', { name: 'Log in' }).click();

  await expect(page.getByRole('alert')).toHaveText('Sorry, this user has been locked out.');
});
