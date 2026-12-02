---
name: setup
description: Install everything needed to run the Automation Playground (Node.js 24, project packages, Playwright browsers) on macOS or Linux, check it with npm run doctor, and start the site. Use when the user types /setup or asks to install, set up, or get the project working on their computer.
---

# Set up the Automation Playground

The person running this is probably a **beginner with no coding experience**. Talk in plain language,
say what each step does in one short sentence before running it, and never assume they know terminal commands.

Work through the steps in order. After each step, tell them in one line whether it worked.
Skip any step that is already done (check first, install only what is missing).

## Ground rules
- Never type or ask for the user's computer password. If a command needs `sudo` or opens a system dialog,
  give the user the exact command in a `bash` code block, explain what it does, and ask them to run it
  themselves in a terminal (or click through the dialog), then tell you when it's done.
- Install only from official sources: nodejs.org, Homebrew (brew.sh), nvm (github.com/nvm-sh/nvm), npm, and Playwright.
- Don't change unrelated system settings. Don't upgrade or remove other software the user already has.
- Run everything from the project root (the folder that contains `package.json`).

## Step 1: Find out what computer this is
Run `uname -s` (Darwin = macOS, Linux = Linux) and `uname -m` (arm64 = Apple Silicon, x86_64 = Intel/AMD).
On Linux also read `/etc/os-release` to know the distribution (Ubuntu/Debian, Fedora, Arch...).
Tell the user what you found, e.g. "You're on a Mac with an Apple chip."

## Step 2: Node.js 24 or newer
Check with `node -v`. If it prints v24 or higher, this step is done.

Otherwise install it **without sudo using nvm** (works on both macOS and Linux, and doesn't touch other projects):
1. If `nvm` is not available (`command -v nvm` after loading `~/.nvm/nvm.sh`), install it with the official script
   from https://github.com/nvm-sh/nvm (the `curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/<latest version>/install.sh | bash` line in its README; look up the current version tag there, don't guess it).
   - **macOS:** if `curl` asks for the Command Line Tools, ask the user to run `xcode-select --install`
     and click **Install** in the window that opens, then continue.
2. Load nvm in the same command you use it: `export NVM_DIR="$HOME/.nvm"; . "$NVM_DIR/nvm.sh"; nvm install 24; nvm alias default 24`.
   Shell state doesn't persist between commands, so prefix every later `node`/`npm`/`npx` command in this session
   with `export NVM_DIR="$HOME/.nvm"; . "$NVM_DIR/nvm.sh"; nvm use 24 >/dev/null;` (or use the absolute path from `nvm which 24`).
3. Confirm with `node -v`.

Alternatives, only if the user prefers them or nvm fails:
- **macOS with Homebrew already installed** (`command -v brew`): `brew install node@24`, then follow the
  "add to PATH" line brew prints (ask the user to add it to `~/.zshrc`).
- **Either OS:** the LTS installer from https://nodejs.org (the user downloads and runs it themselves).

Tell the user they may need to **open a new terminal window** later for `node` to be found outside Claude.

## Step 3: Project packages
Run `npm ci`. This installs the exact package versions listed in `package-lock.json`.
If it fails because `package-lock.json` is missing or out of sync, run `npm install` instead and say so.

## Step 4: Test browsers
Run `npx playwright install` (downloads Chromium, Firefox and WebKit; may take a few minutes, so run it in the background and
wait for it to finish).

- **Linux only:** browsers may also need some system libraries. Test it by launching each browser once:
  `node -e "import('@playwright/test').then(async ({chromium, firefox, webkit}) => { for (const b of [chromium, firefox, webkit]) { const x = await b.launch(); await x.close(); } process.stdout.write('browsers OK\n'); })"`.
  If it reports missing libraries (e.g. "Host system is missing dependencies"), give the user this command to run
  themselves, because it needs their password, then test again:
  ```bash
  sudo npx playwright install-deps
  ```
- **macOS:** nothing extra is needed.

## Step 5: Check everything
Run `npm run doctor`. Every line should be ✅.
- If a line is ❌, follow the "Fix:" text it prints, then run the doctor again.
- If port 4400 is busy and it's not the playground, ask the user whether to start the site on another port
  (e.g. `PORT=4500 npm start`); remember to use the same `PORT` for tests.

## Step 6: Start the site
Use the `/start-server` instructions in `.claude/skills/start-server/SKILL.md`.

## Step 7: Wrap up for the user
Tell them, in a short friendly message:
- The site address: **http://localhost:4400**
- The practice login: `standard_user` / `practice123` (more accounts are in README.md)
- How to stop the site: **Ctrl + C** in the terminal where it runs (or ask Claude to stop it)
- Next step: open **EXERCISES.md** and start with Exercise 1, pasting its prompt into Claude.
- If anything failed and couldn't be fixed, say exactly which step and what the error was.
