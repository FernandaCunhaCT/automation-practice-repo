# Prompt: build your first Page Object Model (POM) structure

Copy everything in the box below and paste it into Claude Code, opened in this folder.
Claude will build a `test/` folder with page objects, a helper and two login specs,
and explain each step on the way.

```text
I'm learning test automation and I want to build my first Page Object Model (POM) structure
from scratch, inside a new folder called `test/` in this repo. Please teach me as you go:
explain each step in plain language before you do it, and keep the code simple.

## What I want to build

test/
  pages/
    BasePage.ts       – a base class that every page object extends
    LoginPage.ts      – page object for /login
    DashboardPage.ts  – page object for /dashboard
    index.ts          – exports every page object from one place
  utils/
    reset.ts          – a helper that calls POST /api/reset to restore the starting data
  specs/
    login.success.spec.ts
    login.errors.spec.ts

## Rules for the page objects
1. BasePage is an abstract class. It holds `page` (Playwright's Page) and `url`, and has a
   `goto()` method that opens `this.url`. Every other page object extends BasePage.
2. Each page object gets its locators as getters (for example `get usernameInput(): Locator`).
   Follow the repo's locator order: getByRole, then getByLabel, then getByTestId, then getByText.
3. Use action methods for things a user does (for example `login(username, password)`) and
   `verify...` methods for checks (for example `verifyErrorMessage(text)`), with web-first
   `expect` assertions inside them.
4. Specs never use raw locators. They only call page object methods.
5. Add a short comment above each class and method that explains WHY it exists, not just what it does.

## Rules for the specs
- Name files `<feature>.<scenario>.spec.ts`.
- Group tests with `test.describe`, and use `test.beforeEach` to call the reset helper and open the login page.
- Practice users: standard_user / practice123 (logs in fine) and locked_user (shows an error).
- login.success.spec.ts: standard_user logs in and the dashboard shows "Welcome, Sam Standard!".
- login.errors.spec.ts: empty username, empty password, wrong password, and locked_user each show the right error message.

## Config
- In playwright.config.ts, change `testDir` to './test/specs'. Keep everything else.
- Update the "Layout" section of CLAUDE.md so it mentions the new `test/` folder.

## How to work
1. First, show me the plan and a short explanation of what POM is and why it helps.
   Wait for my OK before you write any code.
2. Build one file at a time, in this order: BasePage, LoginPage, DashboardPage, index.ts,
   reset.ts, then the specs.
3. Run `npx playwright test --project=chromium` and show me the result. If something fails,
   explain why in simple words before you fix it.
4. At the end, give me a short summary of how a test flows: spec → page object → BasePage → browser.
5. Suggest 2 small exercises I can try on my own next (for example, a ProductsPage).
```

**Next step, once this works:** add a login helper in `test/utils/` that logs in once and
saves the session, so tests for logged-in pages don't have to log in through the form every time.
