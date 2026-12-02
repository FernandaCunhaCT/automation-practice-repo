# 🧪 Automation Playground

A small website that runs on your own computer, built so you can **practice writing automated tests**
with [Playwright](https://playwright.dev) and **Claude Code**. Nothing here is real: all users, products and
payments are fake.

It works the same on **macOS** and **Linux**.

---

## ⚡ Quick start: let Claude Code set it up for you

1. **Install Claude Code**: the desktop app from <https://claude.ai/download>, or the terminal version
   from <https://claude.com/claude-code>.
2. **Get this project on your computer**, either way:
   - **Easiest:** on the GitHub page of this repository click **Code → Download ZIP**, then unzip it
     (for example into your `Documents` folder).
   - **With git:** `git clone https://github.com/ctdouglaspereira/automation-practice-repo.git`
3. **Open the project folder in Claude Code**: in the desktop app choose the folder when starting a session,
   or in a terminal `cd` into the folder and run `claude`.
4. **Type `/setup`** and press Enter.

Claude checks your computer and installs whatever is missing: Node.js, the project packages and the
test browsers. Then it checks everything works and starts the site. If it needs your computer password,
it shows you the command to run yourself. Claude never asks for your password.

Later, type **`/start-server`** whenever you want to start the site again.

Prefer to do it by hand? Follow the steps below.

---

## 1. One-time setup (by hand)

### Install Node.js 24

| macOS | Linux |
|---|---|
| Download the **LTS installer** from <https://nodejs.org>, or with Homebrew: `brew install node@24` | Use [nvm](https://github.com/nvm-sh/nvm): `nvm install 24`, or your package manager |

Check it worked (it should print `v24.something`):

```bash
node -v
```

### Install the project

Open a terminal **in this folder**, then run:

```bash
npm ci
```

```bash
npx playwright install
```

> **Linux only:** if the browsers fail to start, also run `npx playwright install --with-deps`
> (it asks for your password because it installs system libraries).

### Check everything is ready

```bash
npm run doctor
```

You should see only ✅ marks. Each ❌ comes with the command that fixes it.

---

## 2. Start the website

```bash
npm start
```

Open <http://localhost:4400> in your browser. Stop the site with **Ctrl + C** in the terminal (on Mac too).

### Practice accounts

| Username | Password | What happens |
|---|---|---|
| `standard_user` | `practice123` | Normal user |
| `locked_user` | `practice123` | Login fails with a "locked out" error |
| `slow_user` | `practice123` | Login takes 3 seconds (practice waiting) |
| `admin` | `admin123` | Also sees the **Admin** page |

### Pages

| Page | URL | What you can practice |
|---|---|---|
| Login / Logout | `/login` | Forms, error messages, redirects, "remember me" |
| Dashboard | `/` | Reading text, navigation, a browser confirm dialog (Reset data) |
| Forms | `/forms` | Every kind of input, validation, file upload |
| Products | `/products` | Search, filter, sort and paginate a table, add to cart |
| Cart & Checkout | `/cart`, `/checkout` | Quantities, totals, a 3-step wizard |
| Dynamic | `/dynamic` | Waiting, pop-ups, iframes, drag & drop, new tabs, flaky requests |
| To-Dos | `/todos` | Create, edit, delete items, also through the API |
| Profile | `/profile` | Edit details, upload an avatar, change password, dark mode |
| Admin | `/admin` | Role-based access (only `admin` can open it) |

### Reset the data

All data lives in memory. It goes back to the start when you restart the site, when you click
**Reset all data** on the Dashboard, or when a test calls `POST /api/reset`.

---

## 3. Run the tests

| Command | What it does |
|---|---|
| `npm test` | Runs every test in Chromium, Firefox and WebKit (Safari's engine) |
| `npm run test:chromium` | Runs the tests in Chromium only (faster) |
| `npm run test:headed` | Runs the tests with the browser window visible |
| `npm run test:ui` | Opens Playwright's visual test runner (great for learning) |
| `npm run codegen` | Opens a browser that **records your clicks as test code** (the site must be running) |
| `npm run report` | Opens the HTML report of the last run |

You don't need to start the site before `npm test`: Playwright starts it for you.

Put your tests in a `tests/` folder (for example `tests/my-first.spec.ts`). It starts empty: Claude Code creates it with your first test. Until then, `npm test` says "No tests found".

---

## 4. Using Claude Code to write tests

Open Claude Code in this folder and ask in plain English. For example:

> Write a Playwright test that logs in as standard_user, adds the "Yoga Mat" to the cart and checks the cart badge shows 1.

> This test is failing. Run it, explain why in simple words, and fix it.

> Explain what `getByRole` does in the test you just wrote.

See **[EXERCISES.md](EXERCISES.md)** for a step-by-step list of exercises, from beginner to advanced.

Ready to organize your tests? Paste the prompt in **[prompts/pom-structure.md](prompts/pom-structure.md)**
to build your first Page Object Model structure.

---

## 5. Troubleshooting

| Problem | Fix |
|---|---|
| `Port 4400 is already in use` | Another copy of the site is running. Close it, or run `npm run doctor` to see what's wrong |
| `Executable doesn't exist` when running tests | Run `npx playwright install` |
| A test passes on Linux but fails on Mac (or the other way) | Check keyboard shortcuts: use `ControlOrMeta` instead of `Control` or `Meta` |
| Screenshot comparison fails on the other computer | Normal: fonts render differently on each OS. Playwright stores one reference image per OS |

## Project layout

```
server/          the website's backend (Express) and REST API
site/pages/      the HTML pages
site/public/     CSS, JavaScript and static files
tests/          your tests (created when you write the first one)
scripts/         helper scripts (npm run doctor)
```
