# PLAY-101 · Apply a promo code on the Cart page

| Field     | Value                          |
|-----------|--------------------------------|
| Type      | Story                          |
| Priority  | Medium                         |
| Component | Shop · Cart / Checkout         |
| Status    | Draft – waiting for validation |
| Pages     | `/cart`, `/checkout`           |

## Description

**As a** shopper
**I want to** type a promo code on the Cart page
**So that** I get a discount on my order before I go to checkout.

Today the Cart page shows Items, Subtotal, Shipping, Tax (8%) and Total. We want to add a
**"Promo code"** box to the **Order summary** card. When a valid code is applied, a new
**Discount** row appears in the summary and the Tax and Total change to match.

Only **one** promo code can be active at a time. The applied code is saved on the server for
that user, so it is still there after a page reload, and it is used when the order is placed.
`POST /api/reset` removes any applied code.

### Promo codes to support

| Code        | What it does                                   | Rule                                        |
|-------------|------------------------------------------------|---------------------------------------------|
| `SAVE10`    | 10% off the subtotal                           | Any cart that is not empty                  |
| `WELCOME5`  | $5.00 off the subtotal                         | Subtotal must be **$25.00 or more**         |
| `FREESHIP`  | Shipping becomes FREE                          | Any cart that is not empty                  |
| `EXPIRED20` | Nothing – this code exists but has expired     | Always rejected                             |

### How the totals are calculated (with a code applied)

1. **Subtotal** – sum of the line totals (same as today, no discount in it).
2. **Discount** – worked out from the subtotal, rounded to cents.
3. **Shipping** – $5.00, or FREE when the subtotal (before the discount) is $100 or more,
   or when `FREESHIP` is applied.
4. **Tax** – 8% of *(subtotal − discount)*, rounded to cents.
5. **Total** – *(subtotal − discount) + shipping + tax*.

## Acceptance criteria

**AC1 – Apply a valid percentage code**
- **Given** I am logged in as `standard_user` and my cart has 1 × *Mechanical Keyboard* ($89.50)
- **When** I type `SAVE10` in the Promo code field and click **Apply**
- **Then** a success message says `Promo code SAVE10 applied`
- **And** a **Discount** row shows `-$8.95`
- **And** Subtotal stays `$89.50`, Shipping is `$5.00`, Tax is `$6.44` and Total is `$91.99`

**AC2 – Codes ignore upper/lower case and extra spaces**
- **Given** my cart is not empty
- **When** I apply `  save10 ` (lower case, with spaces before and after)
- **Then** it is accepted the same as `SAVE10`, and the summary shows the code as `SAVE10`

**AC3 – Unknown and expired codes are rejected**
- **When** I apply `HELLO123` **Then** an error under the field says `Promo code not found.`
- **When** I apply `EXPIRED20` **Then** the error says `This promo code has expired.`
- **And** in both cases there is no Discount row and the totals do not change
- **And** clicking **Apply** with an empty field shows `Please enter a promo code.`

**AC4 – Minimum subtotal for `WELCOME5`**
- **Given** my cart has 1 × *Wireless Mouse* ($12.99)
- **When** I apply `WELCOME5`
- **Then** the error says `This code needs a subtotal of at least $25.00.`
- **When** I change the quantity to 2 (subtotal $25.98) and apply `WELCOME5` again
- **Then** the Discount row shows `-$5.00`, Shipping `$5.00`, Tax `$1.68`, Total `$27.66`

**AC5 – Free shipping code**
- **Given** my cart has 1 × *Wireless Mouse* ($12.99)
- **When** I apply `FREESHIP`
- **Then** Shipping shows `FREE`, there is no Discount row, Tax is `$1.04` and Total is `$14.03`
- **And** the "Add $… more for free shipping" hint is hidden

**AC6 – Only one code at a time, and it can be removed**
- **Given** `SAVE10` is applied
- **Then** the input and Apply button are replaced by the text `SAVE10 applied` and a **Remove** button
- **When** I click **Remove**
- **Then** the Discount row disappears, the totals go back to the values without a discount,
  and the empty Promo code field and Apply button are shown again

**AC7 – Code stays after reload and is dropped when the rule is no longer met**
- **Given** `WELCOME5` is applied to a cart with a subtotal of $25.98
- **When** I reload the page **Then** `WELCOME5` is still applied
- **When** I change the quantity so the subtotal drops below $25.00
- **Then** the code is removed automatically and a message says
  `WELCOME5 was removed: subtotal is below $25.00.`
- **And** when I remove every item from the cart, any applied code is removed too

**AC8 – The discount is used when the order is placed**
- **Given** `SAVE10` is applied to 1 × *Mechanical Keyboard* (cart Total `$91.99`)
- **When** I go to checkout and place the order with valid details
- **Then** the confirmation shows **Total paid: $91.99**
- **And** after the order the cart is empty and no promo code is applied

## Test data

| User            | Password      | Notes                          |
|-----------------|---------------|--------------------------------|
| `standard_user` | `practice123` | Use for all scenarios          |

| Product             | Price   | Stock |
|---------------------|---------|-------|
| Wireless Mouse      | $12.99  | 7     |
| Mechanical Keyboard | $89.50  | 14    |

Valid checkout card number for AC8: any 16 digits, e.g. `4242 4242 4242 4242`.
Run `POST /api/reset` (or restart the site) before each scenario so cart and codes start clean.

## Notes for the developer

- Server: add the code rules and totals in `server/routes/shop-routes.js` (`cartSummary`).
  Suggested API: `POST /api/cart/promo { code }` and `DELETE /api/cart/promo`.
  `GET /api/cart` should also return `promoCode` and `discount`.
- Store the applied code per user in `server/store.js` so `reset()` clears it.
- UI: `site/pages/cart.html` + `site/public/js/cart.js`. Suggested test ids:
  `promo-input`, `promo-apply`, `promo-error`, `promo-applied`, `summary-discount`.
  Leave the **Remove** button for the promo code **without** a `data-testid` on purpose
  (with the usual HTML comment) so QA can practice `getByRole`.
- Give the input a visible `<label>` "Promo code" so it can be found with `getByLabel`.
- Use `logger` from `server/logger.js`, no `console.*`.

## Out of scope

- Applying a code on the Checkout page.
- Admin screen to create or edit codes.
- Stacking more than one code.
