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

test('getByLabel("Email") finds two elements, so we have to be more specific', async ({ page }) => {
  // getByLabel looks for labels that CONTAIN the text, ignoring upper/lower case.
  // Two labels on this page contain "Email":
  //   1. "Email *"  -> the email text box
  //   2. "Email"    -> the radio button under "Favorite contact method"
  await expect(page.getByLabel('Email')).toHaveCount(2);

  // Fix 1: exact: true means the whole label must match, letter for letter.
  await expect(page.getByLabel('Email *', { exact: true })).toHaveAttribute('type', 'email');
  await expect(page.getByLabel('Email', { exact: true })).toHaveAttribute('type', 'radio');

  // Fix 2: getByRole says which KIND of element you want, plus its name.
  await expect(page.getByRole('textbox', { name: 'Email' })).toHaveCount(1);
  await expect(page.getByRole('radio', { name: 'Email' })).toHaveCount(1);
});

test('the Reset button clears the Bio and the other fields', async ({ page }) => {
  // Bio has no data-testid on purpose. getByLabel finds it by its <label>, just like
  // a person reading the form would.
  const bio = page.getByLabel('Bio');
  // Reset has no data-testid either. getByRole finds "a button whose name is Reset".
  const resetButton = page.getByRole('button', { name: 'Reset' });

  // Type something in a few fields so there is something to reset.
  await bio.fill('Hello!');
  await page.getByRole('textbox', { name: 'Email' }).fill('ana@example.test');
  await page.getByRole('radio', { name: 'SMS' }).check();

  // The counter under Bio counts the characters as you type: "Hello!" has 6.
  await expect(page.getByTestId('bio-counter')).toHaveText('6 / 200');

  await resetButton.click();

  // Everything goes back to how the page started.
  await expect(bio).toHaveValue('');
  await expect(page.getByTestId('bio-counter')).toHaveText('0 / 200');
  await expect(page.getByRole('textbox', { name: 'Email' })).toHaveValue('');
  // "Email" is the contact method that is selected when the page first opens.
  await expect(page.getByRole('radio', { name: 'Email' })).toBeChecked();
  // The site also shows a short pop-up message (a "toast").
  await expect(page.getByText('Form was reset.')).toBeVisible();
});

test('submitting the empty form shows an error for each required field', async ({ page }) => {
  const submitButton = page.getByRole('button', { name: 'Submit' });
  const fullNameError = page.getByTestId('full-name-error');
  const emailError = page.getByTestId('email-error');
  const termsError = page.getByTestId('terms-error');

  // Click Submit without filling anything in.
  await submitButton.click();

  // The three required fields (the ones marked with *) each show their own message.
  await expect(fullNameError).toHaveText('Full name is required.');
  await expect(emailError).toHaveText('Email is required.');
  await expect(termsError).toHaveText('You must accept the terms.');
  // A summary box at the top lists the same three fields.
  await expect(page.getByTestId('form-error-summary')).toHaveText(
    'Please fix the highlighted fields. (Full name, Email, Terms)',
  );
  // aria-invalid tells screen readers which field is wrong. Checking it makes sure
  // the error is not only shown in red, but also announced.
  await expect(page.getByLabel('Full name')).toHaveAttribute('aria-invalid', 'true');
  // The form did NOT go through: the result panel stays hidden.
  await expect(page.getByTestId('result-panel')).toBeHidden();

  // Now fix only one field and submit again.
  // The errors are checked again on every Submit (not while typing), so we must click Submit.
  await page.getByLabel('Full name').fill('Ana Tester');
  await submitButton.click();

  // Full name's error is gone. toBeEmpty means the error box has no text left.
  await expect(fullNameError).toBeEmpty();
  await expect(page.getByLabel('Full name')).not.toHaveAttribute('aria-invalid');
  // The two fields we did not fix still show their errors.
  await expect(emailError).toHaveText('Email is required.');
  await expect(termsError).toHaveText('You must accept the terms.');
  // And the summary no longer mentions Full name.
  await expect(page.getByTestId('form-error-summary')).toHaveText(
    'Please fix the highlighted fields. (Email, Terms)',
  );
});

test('uploads a profile picture made inside the test', async ({ page }) => {
  const fileInput = page.getByLabel('Profile picture');
  const fileInfo = page.getByTestId('file-info');

  // Before choosing a file, the page says so.
  await expect(fileInfo).toHaveText('No file selected');

  // We create the "picture" in memory instead of keeping an image file in the repo.
  // Buffer.alloc(2048) makes exactly 2048 bytes, so we know which size the page should show.
  // The content doesn't need to be a real image: the site only reads the name and size.
  await fileInput.setInputFiles({
    name: 'my-avatar.png',
    mimeType: 'image/png',
    buffer: Buffer.alloc(2048),
  });

  // The page shows the file name and its size. 2048 bytes = 2 KB, shown as "2.0 KB".
  await expect(fileInfo).toHaveText('my-avatar.png (2.0 KB)');

  // Removing the file: an empty list means "no file chosen".
  await fileInput.setInputFiles([]);
  await expect(fileInfo).toHaveText('No file selected');

  // Choose a tiny file again (5 bytes: the letters of "hello"), so we also see the "B" (bytes) format.
  await fileInput.setInputFiles({
    name: 'tiny.png',
    mimeType: 'image/png',
    buffer: Buffer.from('hello'),
  });
  await expect(fileInfo).toHaveText('tiny.png (5 B)');

  // Fill only the required fields, so the form can be submitted.
  await page.getByLabel('Full name').fill('Ana Tester');
  await page.getByRole('textbox', { name: 'Email' }).fill('ana@example.test');
  await page.getByRole('checkbox', { name: 'I accept the terms and conditions' }).check();
  await page.getByRole('button', { name: 'Submit' }).click();

  // Only the file NAME is sent to the server, so that is what the result table shows.
  await expect(page.getByTestId('result-profile-picture')).toHaveText('tiny.png');
});
