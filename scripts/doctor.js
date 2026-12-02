// Checks that this computer is ready to run the playground and its tests.
// Run with: npm run doctor   (works the same on macOS and Linux)
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = Number(process.env.PORT) || 4400;
const results = [];

function report(ok, label, fix) {
  results.push(ok);
  process.stdout.write(`${ok ? '✅' : '❌'} ${label}\n`);
  if (!ok && fix) process.stdout.write(`   → Fix: ${fix}\n`);
}

function checkNode() {
  const major = Number(process.versions.node.split('.')[0]);
  report(
    major >= 24,
    `Node.js ${process.versions.node} (need 24 or newer)`,
    process.platform === 'darwin'
      ? 'Install Node 24 from https://nodejs.org or run: brew install node@24'
      : 'Install Node 24 with nvm (nvm install 24) or from https://nodejs.org',
  );
}

function checkPackages() {
  const ok = fs.existsSync(path.join(rootDir, 'node_modules', '@playwright', 'test'));
  report(ok, 'Project packages installed', 'Run: npm ci');
  return ok;
}

async function checkBrowsers() {
  try {
    const { chromium, firefox, webkit } = await import('@playwright/test');
    for (const [name, browser] of Object.entries({ chromium, firefox, webkit })) {
      const ok = fs.existsSync(browser.executablePath());
      report(ok, `Playwright browser: ${name}`, 'Run: npx playwright install');
    }
  } catch {
    report(false, 'Playwright browsers', 'Run: npm ci, then: npx playwright install');
  }
}

async function isPlaygroundRunning() {
  try {
    const response = await fetch(`http://localhost:${PORT}/api/me`);
    return response.status === 401 || response.status === 200;
  } catch {
    return false;
  }
}

function isPortFree() {
  return new Promise((resolve) => {
    const server = net.createServer();
    server.once('error', () => resolve(false));
    server.once('listening', () => server.close(() => resolve(true)));
    server.listen(PORT);
  });
}

async function checkPort() {
  if (await isPlaygroundRunning()) {
    report(true, `The playground is already running at http://localhost:${PORT}`);
    return;
  }
  report(
    await isPortFree(),
    `Port ${PORT} is free`,
    `Another program is using port ${PORT}. Close it, or start the site on another port.`,
  );
}

checkNode();
if (checkPackages()) await checkBrowsers();
await checkPort();

const failed = results.filter((ok) => !ok).length;
process.stdout.write(
  failed === 0
    ? '\n🎉 All good! Start the site with: npm start\n'
    : `\n${failed} problem(s) found. Follow the fixes above, then run npm run doctor again.\n`,
);
process.exitCode = failed === 0 ? 0 : 1;
