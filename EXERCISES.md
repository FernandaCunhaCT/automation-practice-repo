# 🏋️ Exercises

Work through these in order. Each exercise says **what to test**, gives a **prompt you can paste into
Claude Code**, and lists **what to learn** from it.

**How to work on each one:**
1. Open the page in your browser (`npm start`, then <http://localhost:4400>) and do the steps by hand first.
2. Paste the prompt into Claude Code. Read the test it writes, and ask it to explain anything unclear.
3. Run the test: `npx playwright test tests/<file>.spec.ts --project=chromium --headed`
4. **Break it on purpose:** change an expected text in the test and run it again. Read the error message. Then undo.

> Tip: `npm run test:ui` opens a visual runner where you can click through each step of a test.
> Tip: `npm run codegen` records your clicks as test code. Compare it with what Claude writes.

---

## Level 1: First steps (Login page)

**1. Successful login**
> Write a Playwright test in tests/login.spec.ts that logs in as standard_user with password practice123 and checks that the dashboard shows "Welcome, Sam Standard!". Explain each line in simple words.

Learn: `page.goto`, `fill`, `click`, `expect(...).toHaveText`.

**2. Error messages**
> Add tests for: empty username, empty password, wrong password, and locked_user. Each should check the exact error message.

Learn: testing the "unhappy path", `toContainText` vs `toHaveText`.

**3. Waiting for a slow login**
> Write a test that logs in as slow_user. It should check that the button shows "Logging in…" while waiting, and the dashboard appears after.

Learn: Playwright waits automatically; why you should never use fixed sleeps.

**4. Logout and protected pages**
> Write a test that logs in, logs out, and then checks that opening /todos sends me back to the login page.

Learn: `toHaveURL`, sessions and cookies.

**5. Show password button**
> Test that the "Show" button changes the password field from hidden to visible text and back.

Learn: checking attributes with `toHaveAttribute`.

---

## Level 2: Locators (Forms page)

**6. Fill every input**
> Write a test that fills every field on /forms, submits it, and checks each value in the result table.

Learn: text inputs, `selectOption`, `check`, radio buttons, date inputs, sliders.

**7. Find elements without test ids**
> On /forms the Reset button and the Bio textarea have no data-testid. Write a test that uses them with getByRole and getByLabel. Explain why getByLabel('Email') matches two elements and how to fix it.

Learn: `getByRole`, `getByLabel`, `exact: true`, why "strict mode" errors happen.

**8. Validation**
> Test that submitting the empty form shows an error for each required field, and that fixing one field removes its error.

Learn: `toBeVisible`, `toBeHidden`.

**9. File upload**
> Test the profile picture upload on /forms using a small file created inside the test.

Learn: `setInputFiles`.

**10. Log in once, reuse it everywhere**
> Show me how to log in once with a Playwright "setup project" and storageState, so my other tests start already logged in.

Learn: test setup, `storageState`, faster tests.

---

## Level 3: Real user journeys (Products, Cart, Checkout)

**11. Search and filter**
> Test that searching "mug" on /products shows only Ceramic Mug, and that choosing the Books category shows 6 products.

**12. Sorting**
> Test that clicking the Price header sorts the table from cheapest to most expensive, and clicking again reverses it.

Learn: reading many elements with `allTextContents()`, comparing lists.

**13. Full purchase**
> Write an end-to-end test: add two different products to the cart, check the totals on /cart, complete the checkout with fake data, and check an order number like ORD-1001 is shown and the cart badge disappears.

Learn: longer flows, `test.step` to organise them.

**14. Page Object Model**
> Refactor my cart and checkout tests to use the Page Object Model. Explain what it is and why it helps.

Learn: organising test code so it is easy to maintain.

**15. Data-driven tests**
> Write one test that runs for each practice user (standard_user, locked_user, slow_user, admin) and checks what each one sees after trying to log in.

Learn: looping over test data.

---

## Level 4: Tricky things (Dynamic page)

**16. Waiting for content**
> Test the "Delayed content" and "Appearing element" sections on /dynamic without using waitForTimeout.

**17. Browser dialogs**
> Test the alert, confirm (both OK and Cancel) and prompt buttons on /dynamic.

Learn: `page.on('dialog')`, `dialog.accept()`, `dialog.dismiss()`.

**18. iframes, new tabs, shadow DOM**
> Test the iframe greeting, the "open in new tab" link, and the shadow DOM button on /dynamic.

Learn: `frameLocator`, `context.waitForEvent('page')`, how Playwright sees inside shadow roots.

**19. Drag and drop + hover menu**
> Test moving "Fix a bug" to the Done column with drag and drop, and choosing "Settings" from the hover menu.

Learn: `dragTo`, `hover`.

**20. Keyboard shortcuts on Mac and Linux**
> Test that pressing Ctrl+K (Cmd+K on Mac) in the keyboard section is detected. It must pass on both macOS and Linux.

Learn: `ControlOrMeta`.

**21. A flaky test**
> Write a test for the "Flaky request" button that expects success. Run it 10 times with --repeat-each=10. Explain why it sometimes fails and the right ways to deal with flaky tests.

Learn: what flakiness is; retries vs. fixing the cause; `page.route` to fake a server response.

---

## Level 5: API and beyond

**22. API tests**
> Write API tests (no browser) for /api/todos covering create, read, update, delete and the validation errors.

**23. Mix API and UI**
> Create 3 to-dos through the API, then open /todos in the browser and check they appear. Then delete one in the UI and check through the API that it is gone.

**24. Admin access**
> Test that admin can open /admin and sees 4 users with locked_user marked "Locked", and that standard_user gets a 403 page.

**25. Visual comparison**
> Add a screenshot comparison test for the login page. Explain why the reference image is different on Mac and Linux.

Learn: `toHaveScreenshot`, per-OS snapshots.
