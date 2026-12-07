---
name: automate-ticket
description: Use when the user asks to automate a ticket from the tickets/ folder (for example PLAY-101) as Playwright end-to-end tests, or says "automate ticket", "automate PLAY-101", "write E2E for this ticket", "add Playwright coverage", or "turn these scenarios into tests". Writes runnable specs for the ticket's acceptance criteria in the active test folder (tests/ or the POM in test/), runs them against the local site, and reports. Never commits unless asked.
---

# Automate a Ticket

## Overview

Act as a senior QA automation engineer and turn a ticket's acceptance criteria into Playwright tests. The output is real, runnable code in the repo's active test folder, green on every run when the feature works, red when it does not, and leaving the site's data as it found it.

The user is a QA student and may be a beginner. Explain what you do in plain language, keep tests simple and readable, and follow the comment style in `CLAUDE.md`: short comments that explain *why*, not just *what*.

Principles, in order:

1. **A test must be able to fail.** An assertion that cannot tell working behavior from broken behavior reports coverage that does not exist. See "Assertion strength". It is the most common way this work goes wrong.
2. **The ticket is the expected result.** Assert the values the ticket states. Never change an expected value to match what the site does. If they differ, that is a finding, not a test to "fix".
3. **Probe, never diagnose by plausibility.** A believable explanation is not evidence. Get the datum that would refute it before you act on it. See "Diagnose from evidence".
4. **Assert what the title claims.** A title that promises more than the body verifies is a false coverage claim.
5. **Follow the active structure.** Plain specs in `tests/`, or page objects when the POM in `test/` is active. See "Find the active test folder".
6. **Start from known data.** Every test that changes data starts with `POST /api/reset`.
7. **Do not overengineer.** Write the simplest spec that proves the scenario. No helpers "for later", no new fixtures or base classes unless a scenario cannot reuse what exists.
8. **Reliability over cleverness.** Web-first assertions, no fixed waits.

## Setup

### Load the ticket

Tickets are Markdown files in `tickets/`, named `<key>-<short-title>.md` (for example `tickets/play-101-promo-codes.md`). Take the ticket from the user's request: a key such as `PLAY-101` or a file path. Find the file with a case-insensitive match on the key. If no ticket is given, list the files in `tickets/` and ask which one to automate.

Read the description, acceptance criteria, test data, notes for the developer, and out-of-scope list. Each `ACn` Given/When/Then block is one scenario. If the user shares a `/test-ticket` report, its bugs and extra scenarios count too. When a scenario is vague, resolve it against the running site in step 1 of the workflow. Do not guess.

**The ticket is the only source of truth for expected behavior.** Files in `prompts/` and elsewhere are setup instructions for building the feature, not requirements. If the code or any other file disagrees with the ticket, the ticket wins.

### Find the active test folder

Open `playwright.config.ts` and read `testDir`:

| `testDir` | Structure | Where new code goes |
|---|---|---|
| `./tests` | Plain specs | `tests/<feature>.spec.ts`. Locators directly in the spec, like `tests/login.spec.ts`. |
| `./test/specs` | Page Object Model | Locators and actions in `test/pages/` (exported from `test/pages/index.ts`), helpers in `test/utils/`, specs in `test/specs/<feature>.<scenario>.spec.ts`. |

Follow the conventions for that structure in `CLAUDE.md`. With the POM, specs call page object methods only, locators are getters, action methods are named after what a user does, and `verify...` methods hold the `expect` checks.

### The environment

Tests always run against the local site at `http://localhost:4400` (`baseURL` in `playwright.config.ts`). Playwright starts the site itself through `webServer`, or reuses one that is already running. If Node, packages, or browsers are missing, follow `.claude/skills/setup/SKILL.md`.

Facts that matter for automation (more in `CLAUDE.md`):

- Practice users: `standard_user` / `practice123`, `locked_user`, `slow_user` (3s login), `admin` / `admin123`.
- Data lives in memory and tests share it, so the config runs **1 worker**. `POST /api/reset` restores the starting data without logging anyone out.
- Login through the API when login is not what the test is about: `await page.request.post('/api/login', { data: { username, password } })`. Use `page.request`, not the `request` fixture, so the session cookie lands in the page's browser context.
- Some behavior is slow or unreliable on purpose: `slow_user` login, `/api/flaky`, `/api/delayed`, infinite scroll, and products with 0 stock. Do not build tests that depend on `/api/flaky` passing.

### Boundaries

- Never commit, push, or create a branch unless the user asks. Stop after the files are written and verified.
- Change only test code (`tests/` or `test/`, and `playwright.config.ts` only when the structure needs it). Application code in `server/` and `site/` is out of scope. A product defect becomes a finding in the report, never a code fix.
- Write code, comments, and test titles in English.

## Workflow

### 1. Study the feature and the existing tests

Automation is reliable only when it mirrors what already works. Before you write anything:

- Read the **feature code** so assertions target real behavior: `git status` and `git diff` for uncommitted work, or `git log --oneline` and `git diff main...<branch>`. Look at `server/routes/*.js` for the API and rules, `site/pages/<page>.html` and `site/public/js/<page>.js` for the UI, and `server/seed.js` for prices and constants. Note validation, conditional rendering, rounding, and error messages.
- **Open the page in the browser** (the built-in browser pane) and look at it. Check the real roles, labels, and test ids before you write a locator. Read `site/pages/*.html` for elements that have no `data-testid` on purpose; use `getByRole` or `getByLabel` for those.
- Read the **existing specs** (and page objects, when the POM is active) to match structure, naming, comment style, and assertion style. Reuse and extend existing page objects; do not create a new one when an existing one covers the page.

### 2. Write the plan before the code

Show the user a short plan first: one line per test with its title, the AC it covers, the user it logs in as, the starting data, and the exact value it asserts. Wait for the user's OK before you write code, so the student understands what will be built.

### 3. Naming and structure

- **Plain specs:** `tests/<feature>.spec.ts`, for example `tests/promo-codes.spec.ts`.
- **POM specs:** `test/specs/<feature>.<scenario>.spec.ts`, for example `test/specs/cart.promo-codes.spec.ts`.
- **Describe:** `test.describe('<TICKET-KEY> <feature>', ...)`, for example `test.describe('PLAY-101 Promo codes', ...)`, so a run can be filtered with `-g "PLAY-101"`.
- **Test titles:** start with the AC, for example `'AC1 – SAVE10 takes 10% off and updates tax and total'`.
- **File comment at the top:** one or two lines on what the feature does and which ticket it comes from.

### 4. Data and setup

- **Reset first.** Every test that changes data starts with `await request.post('/api/reset')` (or the reset helper in `test/utils/` when the POM is active), usually in `test.beforeEach`.
- **Build the state through the API, test through the UI.** Logging in and adding items to the cart through `page.request` is faster and steadier than clicking. Do the thing the AC is about through the UI, the way a user would.
- **Use the ticket's test data.** Take products, users, and expected values from the ticket's Test data section and ACs. Check product ids and prices in `server/seed.js` or `GET /api/products`, never guess them.
- **Shortcuts:** use `ControlOrMeta`, never `Control` or `Meta` alone, so tests work on macOS and Linux.

### 5. Assertion strength

Before every assertion ask: if the behavior in the title were broken, would this line turn red? Reject these shapes:

- **Circular assertions.** The locator is defined by the text being asserted, so it cannot fail independently of the locator resolving. Keep the locator stable and put the expected value in the assertion, so a mismatch produces a clear diff instead of "locator not found".

  ```ts
  await expect(page.getByText('$91.99')).toBeVisible(); // passes if $91.99 appears anywhere
  await expect(page.getByTestId('summary-total')).toHaveText('$91.99'); // real comparison
  ```

- **Restating a precondition.** If the setup already waited for something to appear, asserting it is visible proves nothing. Assert what the setup did not establish.
- **Existence only where a value is available.** "A discount row is visible" does not prove the discount is right. Assert the exact text.
- **Partial checks where the ticket gives several values.** When an AC lists Subtotal, Shipping, Tax, and Total, assert all of them. A bug often hides in the one value you skipped.
- **Negative assertions right after an action.** `expect(error).toBeHidden()` passes on the first check, before the error has a chance to appear. Wait for a positive signal first (a success message, a changed total), then assert the negative.
- **Optimistic UI only.** Prefer a persistence round-trip: act, reload the page, then assert the value again. When the ticket says something is saved, a reload proves it.

**Use `toHaveText` for exact values** and `toContainText` only when the rest of the text truly does not matter.

**When a test fails because of a product bug:** keep the ticket's expected value. Reproduce the failure, then tell the user which AC fails, the expected and actual values, and why you believe it is a product bug and not a test mistake. Ask whether to leave the test failing or mark it with `test.fail()` and a comment that names the bug. A test marked `test.fail()` must fail every time for that reason. Prove it: remove the marker, run it, read the real failure message, put the marker back.

### 6. Reliability rules

- **Never `waitForTimeout`, never a fixed sleep.** Web-first assertions (`await expect(locator).toHaveText(...)`) retry on their own.
- **Wait for the page to be ready before the first click.** Pages build content with JavaScript after loading. Wait for something the page renders itself (a table row, a summary value) before interacting with it.
- **Toast messages disappear.** Assert them right after the action that shows them, with `toHaveText` or `toContainText`.
- **Tests must not depend on each other.** Each test resets and builds its own state, so it passes alone and in any order.

### 7. Implement

- **Locators:** follow the order in `CLAUDE.md`: `getByRole`, `getByLabel`, `getByTestId`, `getByText`. Avoid long CSS or XPath chains.
- **POM:** new locators as getters, new actions as small methods, new `verify...` methods for checks, a short comment above each that explains why it exists. Export new page objects from `test/pages/index.ts`.
- **One scenario per `test`.** An AC with two separate checks can be two tests if that reads more clearly.
- **TypeScript:** no `any`. Give helper parameters explicit types.
- **Comments:** short and about the reason (why reset, why login through the API, why this value). The student reads these to learn.

### 8. Verify before finishing

```bash
npx playwright test <spec file> --project=chromium
npx playwright test <spec file> --project=chromium --repeat-each=3
npx playwright test <spec file>
```

- Run the new file in Chromium first, then three times in a row to catch flaky tests, then in all three browsers (Chromium, Firefox, WebKit).
- **Prove each new test can fail.** For each test, name the plausible bug that would turn it red. If you cannot, the assertion is too weak. For one test, change an expected value on purpose, run it, show the student the red result, then put the value back.
- **Grep for `.only`** before you finish. One leftover `test.only` silently skips every other test.
- **Run the whole suite once** with `npm run test:chromium` to make sure the new tests did not break the existing ones (shared data, reset).

### 9. Diagnose from evidence, never from a plausible story

When a test fails, the first explanation that fits is usually wrong.

- **Get the datum before you theorize.** Open the HTML report (`npm run report`), read the error message and the screenshot or trace in `test-results/`, call the API (`GET /api/cart`), or look at the page in the browser.
- **Test mistake or product bug?** Compare the actual value with the ticket. If the ticket and the actual value differ, check the locator points at the right element and the setup built the right data. Only then call it a product bug.
- **Check the shared cause first.** Many tests failing at once usually means one cause: the site did not start, the data was not reset, or a locator on a shared element changed.
- **Say which claims are verified and which are inferred.** "The cart badge shows 3 after adding 2 items" is evidence. "The add-to-cart request runs twice" is inference until you have checked the network requests or the code.
- **When you were wrong, say so plainly** and say what corrected you.

## Required Final Report

| Item | Content |
|---|---|
| Ticket | `PLAY-101` |
| Structure | Plain specs in `tests/` or POM in `test/` |
| Files | New or edited specs, page objects, helpers |
| Run | The commands and their results: `N passed, M failed`, in which browsers |

Then:

- **Scenarios:** one line per test: the AC it covers and the value it asserts.
- **Failing tests:** each with the AC, expected value, actual value, and whether it is a product bug or still unknown. Any `test.fail()` markers and why.
- **Out of scope:** anything you deliberately left out and why.
- **How to run:** the command the student can paste, for example `npx playwright test tests/promo-codes.spec.ts --project=chromium`.
- **What to learn from it:** one or two sentences on a technique used in these tests that the student can reuse.

If the site could not start, say the tests are unrun. Never claim they pass.

## Important Behavior

Your job is to prove the scenario, not to produce a green run. A test that passes against a broken page is worse than no test. Reuse what the repo already has before you build anything, keep the tests readable for a beginner, and keep the change small enough to review in one sitting.
