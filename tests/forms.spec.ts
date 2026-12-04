import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  // /forms is only shown to logged-in users. Logging in through the API is much faster
  // than filling in the login page, and the login itself is already tested in login.spec.ts.
  // page.request shares cookies with the page, so the browser is logged in too.
  await page.request.post('/api/login', {
    data: { username: 'standard_user', password: 'practice123' },
  });
  await page.goto('/forms');
});

test('fills every field, submits, and shows each value in the result table', async ({ page }) => {
  // --- Text fields ---
  await page.getByLabel('Full name').fill('Ana Tester');
  // "Email" and "Phone" are also names of radio buttons further down, so we say which kind
  // of element we want: a "textbox" (a box you type into).
  await page.getByRole('textbox', { name: 'Email' }).fill('ana@example.test');
  // 8+ characters with upper and lower case, a number and a symbol counts as "strong".
  await page.getByLabel('Password').fill('Str0ng!Pass');
  await page.getByRole('textbox', { name: 'Phone' }).fill('+55 11 91234-5678');
  await page.getByLabel('Age').fill('30');
  // Date fields always take the date as year-month-day, whatever language the browser uses.
  await page.getByLabel('Date of birth').fill('1995-05-20');

  // --- Drop-down lists ---
  // selectOption picks by the option's value: "br" is the value of "Brazil".
  await page.getByLabel('Country').selectOption('br');
  // Interests allows several choices, so we pass a list.
  await page.getByLabel('Interests').selectOption(['music', 'travel']);

  // --- Radio buttons and checkboxes ---
  await page.getByRole('radio', { name: 'SMS' }).check();
  await page.getByRole('checkbox', { name: 'JavaScript' }).check();
  await page.getByRole('checkbox', { name: 'Testing' }).check();

  // --- Slider ---
  // fill() also works on a slider: it moves it straight to that number.
  await page.getByLabel('Experience level').fill('8');

  // --- Bio (has no data-testid on purpose, so we find it by its label) ---
  await page.getByLabel('Bio').fill('I love finding bugs.');

  // --- File upload ---
  // Instead of a real image on disk, we hand the browser a small made-up file.
  // The site only sends the file's name, so the content doesn't matter.
  await page.getByLabel('Profile picture').setInputFiles({
    name: 'avatar.png',
    mimeType: 'image/png',
    buffer: Buffer.from('not a real image'),
  });

  // --- Terms (required) ---
  await page.getByRole('checkbox', { name: 'I accept the terms and conditions' }).check();

  // Referral code (read-only), Membership (disabled) and the hidden "form source" field
  // can't be typed into, so we leave them as they are.

  await page.getByRole('button', { name: 'Submit' }).click();

  // --- Check the result ---
  await expect(page.getByRole('heading', { name: 'Submission received' })).toBeVisible();
  // The id goes up by one with every submission (SUB-0001, SUB-0002, ...), so we only
  // check its shape: "SUB-" followed by 4 digits.
  await expect(page.getByTestId('submission-id')).toHaveText(/^SUB-\d{4}$/);

  // One check per row of the result table.
  await expect(page.getByTestId('result-full-name')).toHaveText('Ana Tester');
  await expect(page.getByTestId('result-email')).toHaveText('ana@example.test');
  // The password itself is never shown, only how strong it was.
  await expect(page.getByTestId('result-password-strength')).toHaveText('strong');
  await expect(page.getByTestId('result-phone')).toHaveText('+55 11 91234-5678');
  await expect(page.getByTestId('result-age')).toHaveText('30');
  await expect(page.getByTestId('result-date-of-birth')).toHaveText('1995-05-20');
  // The table shows the option's value ("br"), not the text you see in the list ("Brazil").
  await expect(page.getByTestId('result-country')).toHaveText('br');
  await expect(page.getByTestId('result-interests')).toHaveText('music, travel');
  await expect(page.getByTestId('result-contact-method')).toHaveText('sms');
  await expect(page.getByTestId('result-skills')).toHaveText('JavaScript, Testing');
  await expect(page.getByTestId('result-experience')).toHaveText('8');
  await expect(page.getByTestId('result-bio')).toHaveText('I love finding bugs.');
  await expect(page.getByTestId('result-profile-picture')).toHaveText('avatar.png');
  // These two we didn't touch, so they keep their starting values.
  await expect(page.getByTestId('result-referral-code')).toHaveText('PLAY-2026');
  await expect(page.getByTestId('result-form-source')).toHaveText('forms-playground');
  await expect(page.getByTestId('result-terms')).toHaveText('Yes');
});
