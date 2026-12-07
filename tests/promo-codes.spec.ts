import { test, expect, type Page } from '@playwright/test';

// PLAY-101: a shopper can apply one promo code on the Cart page. The Discount, Tax and Total
// change to match, and the code is saved on the server and used when the order is placed.
// Every test starts already logged in as standard_user (see tests/auth.setup.ts).

// Product ids from server/seed.js (prices from the ticket's Test data).
const WIRELESS_MOUSE = 1; // $12.99
const MECHANICAL_KEYBOARD = 2; // $89.50

// Builds the starting cart through the API. That's faster and steadier than clicking
// through the shop, and adding to the cart is not what these tests are about.
async function addToCart(page: Page, productId: number, quantity: number) {
  const response = await page.request.post('/api/cart', { data: { productId, quantity } });
  expect(response.ok()).toBeTruthy();
}

// Applies a code through the API, for tests where an applied code is only the starting point.
async function applyCodeThroughApi(page: Page, code: string) {
  const response = await page.request.post('/api/cart/promo', { data: { code } });
  expect(response.ok()).toBeTruthy();
}

// Opens the Cart page and waits until the summary shows the expected subtotal.
// The page fills in the summary with JavaScript after loading, so clicking before
// this point could act on an empty page.
async function openCart(page: Page, expectedSubtotal: string) {
  await page.goto('/cart');
  await expect(page.getByTestId('summary-subtotal')).toHaveText(expectedSubtotal);
}

// Types a code in the Promo code field and clicks Apply, like a user would.
async function applyCode(page: Page, code: string) {
  await page.getByLabel('Promo code').fill(code);
  await page.getByRole('button', { name: 'Apply' }).click();
}

test.describe('PLAY-101 Promo codes', () => {
  test.beforeEach(async ({ page }) => {
    // Cart contents and applied codes are shared, saved data. Reset so every test
    // starts from the same empty cart, whatever ran before it.
    // Reset does not log us out, so the saved login keeps working.
    await page.request.post('/api/reset');
  });

  test('AC1 – SAVE10 takes 10% off and updates tax and total', async ({ page }) => {
    await addToCart(page, MECHANICAL_KEYBOARD, 1);
    await openCart(page, '$89.50');

    await applyCode(page, 'SAVE10');

    await expect(page.getByTestId('toast')).toHaveText('Promo code SAVE10 applied');
    // Every value in the summary is checked. Tax is 8% of the price AFTER the discount:
    // 8% of $80.55 = $6.44. A bug that taxes the full $89.50 would show $7.16 instead.
    await expect(page.getByTestId('summary-subtotal')).toHaveText('$89.50');
    await expect(page.getByTestId('summary-discount')).toHaveText('-$8.95');
    await expect(page.getByTestId('summary-shipping')).toHaveText('$5.00');
    await expect(page.getByTestId('summary-tax')).toHaveText('$6.44');
    await expect(page.getByTestId('summary-total')).toHaveText('$91.99');
  });

  test('AC2 – a lower-case code with spaces is accepted as SAVE10', async ({ page }) => {
    await addToCart(page, MECHANICAL_KEYBOARD, 1);
    await openCart(page, '$89.50');

    // Spaces before and after, and lower case: the site should clean this up.
    await applyCode(page, '  save10 ');

    // The summary shows the cleaned-up code, and the discount is the same as AC1.
    await expect(page.getByTestId('promo-applied')).toHaveText('SAVE10 applied');
    await expect(page.getByTestId('summary-discount')).toHaveText('-$8.95');
    await expect(page.getByTestId('summary-total')).toHaveText('$91.99');
  });

  test('AC3 – an unknown code is rejected and totals stay the same', async ({ page }) => {
    await addToCart(page, MECHANICAL_KEYBOARD, 1);
    await openCart(page, '$89.50');

    await applyCode(page, 'HELLO123');

    // Wait for the error first. Only then can "no Discount row" mean something:
    // checked any earlier, it would pass before the server had even answered.
    await expect(page.getByTestId('promo-error')).toHaveText('Promo code not found.');
    await expect(page.getByTestId('summary-discount')).toBeHidden();
    // These are the normal totals without any code.
    await expect(page.getByTestId('summary-tax')).toHaveText('$7.16');
    await expect(page.getByTestId('summary-total')).toHaveText('$101.66');
  });

  test('AC3 – an expired code is rejected and totals stay the same', async ({ page }) => {
    await addToCart(page, MECHANICAL_KEYBOARD, 1);
    await openCart(page, '$89.50');

    await applyCode(page, 'EXPIRED20');

    await expect(page.getByTestId('promo-error')).toHaveText('This promo code has expired.');
    await expect(page.getByTestId('summary-discount')).toBeHidden();
    await expect(page.getByTestId('summary-total')).toHaveText('$101.66');
  });

  test('AC3 – Apply with an empty field asks for a code', async ({ page }) => {
    await addToCart(page, MECHANICAL_KEYBOARD, 1);
    await openCart(page, '$89.50');

    // Click Apply without typing anything.
    await page.getByRole('button', { name: 'Apply' }).click();

    await expect(page.getByTestId('promo-error')).toHaveText('Please enter a promo code.');
  });

  test('AC4 – WELCOME5 needs a $25.00 subtotal', async ({ page }) => {
    await addToCart(page, WIRELESS_MOUSE, 1);
    await openCart(page, '$12.99');

    // $12.99 is below the $25.00 minimum, so the code is refused.
    await applyCode(page, 'WELCOME5');
    await expect(page.getByTestId('promo-error')).toHaveText(
      'This code needs a subtotal of at least $25.00.',
    );

    // Change the quantity to 2. The site saves it when you leave the field (Tab).
    const quantity = page.getByLabel('Quantity for Wireless Mouse');
    await quantity.fill('2');
    await quantity.press('Tab');
    await expect(page.getByTestId('summary-subtotal')).toHaveText('$25.98');

    // The code is still in the field from the first try, so just click Apply again.
    await page.getByRole('button', { name: 'Apply' }).click();

    // Tax is 8% of ($25.98 - $5.00) = $1.68.
    await expect(page.getByTestId('summary-discount')).toHaveText('-$5.00');
    await expect(page.getByTestId('summary-shipping')).toHaveText('$5.00');
    await expect(page.getByTestId('summary-tax')).toHaveText('$1.68');
    await expect(page.getByTestId('summary-total')).toHaveText('$27.66');
  });

  test('AC5 – FREESHIP makes shipping free', async ({ page }) => {
    await addToCart(page, WIRELESS_MOUSE, 1);
    await openCart(page, '$12.99');
    // Before the code, the "Add $… more for free shipping" hint is shown.
    await expect(page.getByTestId('free-shipping-hint')).toBeVisible();

    await applyCode(page, 'FREESHIP');

    await expect(page.getByTestId('summary-shipping')).toHaveText('FREE');
    // FREESHIP takes nothing off the price, so there is no Discount row.
    await expect(page.getByTestId('summary-discount')).toBeHidden();
    await expect(page.getByTestId('summary-tax')).toHaveText('$1.04');
    await expect(page.getByTestId('summary-total')).toHaveText('$14.03');
    // Shipping is already free, so the hint would make no sense any more.
    await expect(page.getByTestId('free-shipping-hint')).toBeHidden();
  });

  test('AC6 – an applied code can be removed', async ({ page }) => {
    await addToCart(page, MECHANICAL_KEYBOARD, 1);
    await openCart(page, '$89.50');
    await applyCode(page, 'SAVE10');

    // Only one code at a time: the field and Apply are replaced by the code and Remove.
    await expect(page.getByTestId('promo-applied')).toHaveText('SAVE10 applied');
    // The Remove button has no data-testid on purpose. exact: true, because the cart row's
    // button is also called "Remove…" ("Remove Mechanical Keyboard").
    const removeCode = page.getByRole('button', { name: 'Remove', exact: true });
    await expect(removeCode).toBeVisible();
    await expect(page.getByLabel('Promo code')).toBeHidden();

    await removeCode.click();

    // Wait for the total to go back to the price without a discount, then check the rest.
    await expect(page.getByTestId('summary-total')).toHaveText('$101.66');
    await expect(page.getByTestId('summary-tax')).toHaveText('$7.16');
    await expect(page.getByTestId('summary-discount')).toBeHidden();
    // The empty field and Apply button are back, ready for another code.
    await expect(page.getByLabel('Promo code')).toHaveValue('');
    await expect(page.getByRole('button', { name: 'Apply' })).toBeVisible();
  });

  test('AC7 – the code is still applied after a reload', async ({ page }) => {
    // Start with WELCOME5 already applied to 2 mice ($25.98).
    await addToCart(page, WIRELESS_MOUSE, 2);
    await applyCodeThroughApi(page, 'WELCOME5');
    await openCart(page, '$25.98');
    await expect(page.getByTestId('promo-applied')).toHaveText('WELCOME5 applied');

    // A reload throws away everything in the page, so whatever shows next
    // must have come back from the server.
    await page.reload();

    await expect(page.getByTestId('promo-applied')).toHaveText('WELCOME5 applied');
    await expect(page.getByTestId('summary-total')).toHaveText('$27.66');
  });

  test('AC7 – WELCOME5 is removed when the subtotal drops below $25.00', async ({ page }) => {
    await addToCart(page, WIRELESS_MOUSE, 2);
    await applyCodeThroughApi(page, 'WELCOME5');
    await openCart(page, '$25.98');

    // Lower the quantity to 1: the subtotal ($12.99) no longer meets the $25.00 rule.
    const quantity = page.getByLabel('Quantity for Wireless Mouse');
    await quantity.fill('1');
    await quantity.press('Tab');

    // Two messages pop up, in this order: the code was removed, and the quantity was saved.
    await expect(page.getByTestId('toast')).toHaveText([
      'WELCOME5 was removed: subtotal is below $25.00.',
      'Updated quantity for Wireless Mouse',
    ]);
    // The field is back, and the total is the normal one: $12.99 + $5.00 + $1.04 tax.
    await expect(page.getByLabel('Promo code')).toBeVisible();
    await expect(page.getByTestId('summary-discount')).toBeHidden();
    await expect(page.getByTestId('summary-total')).toHaveText('$19.03');
  });

  test('AC7 – emptying the cart removes the code', async ({ page }) => {
    await addToCart(page, WIRELESS_MOUSE, 1);
    await applyCodeThroughApi(page, 'FREESHIP');
    await openCart(page, '$12.99');
    await expect(page.getByTestId('summary-shipping')).toHaveText('FREE');

    // Remove the only item. The site asks to confirm in a pop-up.
    await page.getByRole('button', { name: 'Remove Wireless Mouse' }).click();
    await page.getByTestId('remove-confirm').click();
    await expect(page.getByTestId('cart-empty')).toBeVisible();

    // An empty cart hides the promo box, so to see whether the code is really gone,
    // put an item back and look again. With FREESHIP still applied, shipping would be FREE.
    await addToCart(page, WIRELESS_MOUSE, 1);
    await openCart(page, '$12.99');
    await expect(page.getByTestId('summary-shipping')).toHaveText('$5.00');
    await expect(page.getByLabel('Promo code')).toBeVisible();
  });

  test('AC8 – the order is charged the discounted total', async ({ page }) => {
    await addToCart(page, MECHANICAL_KEYBOARD, 1);
    await applyCodeThroughApi(page, 'SAVE10');
    await openCart(page, '$89.50');
    await expect(page.getByTestId('summary-total')).toHaveText('$91.99');

    await page.getByRole('button', { name: 'Proceed to checkout' }).click();

    // Step 1: shipping details (made-up test data).
    await page.getByLabel('Full name').fill('Ana Tester');
    await page.getByLabel('Address').fill('1 Test Street');
    await page.getByLabel('City').fill('Testville');
    await page.getByLabel('ZIP code (5 digits)').fill('12345');
    await page.getByLabel('Country').selectOption({ label: 'Canada' });
    await page.getByTestId('shipping-next').click();

    // Step 2: payment. The ticket says any 16 digits work on this practice site.
    await page.getByLabel('Name on card').fill('Ana Tester');
    await page.getByLabel('Card number').fill('4242 4242 4242 4242');
    await page.getByLabel('Expiry (MM/YY)').fill('12/30');
    await page.getByLabel('CVC').fill('123');
    await page.getByTestId('payment-next').click();

    // Step 3: review, then place the order.
    await expect(page.getByTestId('review-total')).toHaveText('$91.99');
    await page.getByRole('button', { name: 'Place order' }).click();

    // The amount actually charged must be the discounted total, to the cent.
    await expect(page.getByTestId('order-total')).toHaveText('$91.99');

    // After the order the cart is empty...
    await page.goto('/cart');
    await expect(page.getByTestId('cart-empty')).toBeVisible();
    // ...and the code was used up: a new item gets no discount.
    await addToCart(page, MECHANICAL_KEYBOARD, 1);
    await openCart(page, '$89.50');
    await expect(page.getByLabel('Promo code')).toBeVisible();
    await expect(page.getByTestId('summary-total')).toHaveText('$101.66');
  });
});
