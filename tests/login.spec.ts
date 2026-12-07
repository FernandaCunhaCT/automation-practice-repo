import { test, expect } from '@playwright/test';

// The other test files start already logged in (see tests/auth.setup.ts). These tests are
// ABOUT logging in, so they must start logged OUT. An empty storageState means
// "no cookies, nothing saved": a brand-new visitor.
// It also keeps the Logout test below from ending the shared login the other files use.
test.use({ storageState: { cookies: [], origins: [] } });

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

test('slow_user sees a loading button, then the dashboard', async ({ page }) => {
  await page.getByLabel('Username').fill('slow_user');
  await page.getByLabel('Password', { exact: true }).fill('practice123');

  // The button's text changes from "Log in" to "Logging in…" after the click, so a
  // locator by its name would stop matching. The test id stays the same the whole time.
  const loginButton = page.getByTestId('login-button');
  await loginButton.click();

  // While the server is busy (about 3 seconds for slow_user), the button shows
  // "Logging in…" (with the single "…" character) and can't be clicked again.
  await expect(loginButton).toHaveText('Logging in…');
  await expect(loginButton).toBeDisabled();

  // expect() waits up to 5 seconds by default, which is longer than the 3-second
  // delay, so no manual waiting is needed here either.
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Welcome, Sly Slow!');
});

test('after logging out, /todos sends you back to the login page', async ({ page }) => {
  // Log in first, and wait for the dashboard so we know the login really worked.
  await page.getByLabel('Username').fill('standard_user');
  await page.getByLabel('Password', { exact: true }).fill('practice123');
  await page.getByRole('button', { name: 'Log in' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Welcome, Sam Standard!');

  // Click Logout in the header. The site shows a confirmation on the login page.
  await page.getByRole('button', { name: 'Logout' }).click();
  await expect(page.getByText('You have been logged out.')).toBeVisible();

  // Now try to open a page that needs a login, by typing its address directly.
  await page.goto('/todos');

  // The site sends us to the login page. "next=%2Ftodos" in the address is how the site
  // remembers where we wanted to go ("%2F" is the code for "/"), so it can send us back
  // there after we log in again.
  await expect(page).toHaveURL(/\/login\?next=%2Ftodos$/);
  await expect(page.getByRole('button', { name: 'Log in' })).toBeVisible();
});

test('the Show button reveals and hides the password', async ({ page }) => {
  const passwordField = page.getByLabel('Password', { exact: true });
  // The button's text changes between "Show" and "Hide", so we use its test id,
  // which stays the same.
  const toggleButton = page.getByTestId('toggle-password');

  await passwordField.fill('practice123');

  // At the start the password is hidden: the browser shows dots because the
  // field's type is "password".
  await expect(passwordField).toHaveAttribute('type', 'password');
  await expect(toggleButton).toHaveText('Show');

  // Click Show: the field becomes a normal text field, so the password is readable,
  // and the button now offers to hide it again.
  await toggleButton.click();
  await expect(passwordField).toHaveAttribute('type', 'text');
  await expect(toggleButton).toHaveText('Hide');

  // Click Hide: back to dots.
  await toggleButton.click();
  await expect(passwordField).toHaveAttribute('type', 'password');
  await expect(toggleButton).toHaveText('Show');

  // Showing and hiding must not change what was typed.
  await expect(passwordField).toHaveValue('practice123');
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
