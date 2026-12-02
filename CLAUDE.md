# Automation Playground

A local practice website for learning test automation with Playwright. The main user of this repo is a
**beginner with no coding experience**: explain things in plain language, keep tests simple and readable,
and add short comments to tests that explain *why*, not just *what*.

## Setup and starting the site
- To install everything on macOS or Linux, follow `.claude/skills/setup/SKILL.md` (the user can type `/setup`).
  Use it whenever the user asks to install or set up the project, or when `node`, `node_modules` or the browsers are missing.
- To start, restart or stop the site, follow `.claude/skills/start-server/SKILL.md` (`/start-server`).

## Commands
- `npm start` – start the site at http://localhost:4400 (`PORT=xxxx npm start` for another port)
- `npm test` – all Playwright tests in Chromium, Firefox, WebKit (Playwright starts the site itself)
- `npm run test:chromium` – faster, Chromium only
- `npx playwright test tests/some.spec.ts --project=chromium` – one file
- `npm run doctor` – checks Node, packages, browsers and the port

## Must work on macOS and Linux
- No bash-only syntax in npm scripts; build paths with `path.join`; lowercase file names.
- In tests use `ControlOrMeta` for shortcuts, never `Control`/`Meta` alone.

## Layout
- `server/` – Express 5 app. `index.js` (page routes + access rules), `routes/*.js` (REST API under `/api`),
  `store.js` (in-memory data), `seed.js` (starting data and practice users), `logger.js` (use it, no console.*).
- `site/pages/*.html` – pages (protected pages are only served when logged in).
- `site/public/js/app.js` – shared `window.App` helpers (header, api, toast); one `<page>.js` per page.
- `tests/` – learner tests (starts empty; Claude Code creates the tests here).

## Test conventions
- Prefer, in order: `getByRole`, `getByLabel`, `getByTestId`, `getByText`; avoid long CSS/XPath chains.
- Some elements intentionally have no `data-testid` (marked with an HTML comment) for locator practice.
- Use web-first assertions (`await expect(locator).toHaveText(...)`); never `waitForTimeout`.
- Start tests that change data with `await request.post('/api/reset')`. Tests run with 1 worker because data is shared.
- Practice users: `standard_user`/`practice123`, `locked_user`, `slow_user` (3s login), `admin`/`admin123`.

## Deliberate "tricky" behaviors (not bugs)
- `slow_user` login waits 3s; `/api/flaky` fails ~50% of the time; `/api/delayed` and infinite scroll are slow on purpose.
- Some products have 0 stock (Add to cart disabled).
