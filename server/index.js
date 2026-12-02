// Automation Playground server. Start it with: npm start
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { PORT } from './config.js';
import { logger } from './logger.js';
import { getSessionUser, requireApiUser } from './auth.js';
import { authRoutes } from './routes/auth-routes.js';
import { shopRoutes } from './routes/shop-routes.js';
import { todoRoutes } from './routes/todo-routes.js';
import { profileRoutes } from './routes/profile-routes.js';
import { playgroundRoutes } from './routes/playground-routes.js';
import { endSession } from './auth.js';

const rootDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const publicDir = path.join(rootDir, 'site', 'public');
const pagesDir = path.join(rootDir, 'site', 'pages');

const app = express();
app.use(express.json({ limit: '2mb' }));

// ---------- API ----------
app.use('/api', authRoutes);
app.use('/api', playgroundRoutes);
app.use('/api/todos', requireApiUser, todoRoutes);
app.use('/api', requireApiUser, shopRoutes);
app.use('/api', requireApiUser, profileRoutes);
app.use('/api', (req, res) => res.status(404).json({ error: 'Unknown API endpoint.' }));

// ---------- Pages ----------
// path -> [html file, who can see it]
const PAGES = {
  '/login': ['login.html', 'guest'],
  '/': ['dashboard.html', 'user'],
  '/forms': ['forms.html', 'user'],
  '/products': ['products.html', 'user'],
  '/cart': ['cart.html', 'user'],
  '/checkout': ['checkout.html', 'user'],
  '/dynamic': ['dynamic.html', 'user'],
  '/todos': ['todos.html', 'user'],
  '/profile': ['profile.html', 'user'],
  '/admin': ['admin.html', 'admin'],
};

for (const [route, [file, access]] of Object.entries(PAGES)) {
  app.get(route, (req, res) => {
    const user = getSessionUser(req);
    // Never cache pages, so the Back button cannot show a protected page after logout.
    res.set('Cache-Control', 'no-store');
    if (access === 'guest' && user) {
      res.redirect('/');
      return;
    }
    if (access !== 'guest' && !user) {
      res.redirect(`/login?next=${encodeURIComponent(req.originalUrl)}`);
      return;
    }
    if (access === 'admin' && user.role !== 'admin') {
      res.status(403).sendFile(path.join(pagesDir, '403.html'));
      return;
    }
    res.sendFile(path.join(pagesDir, file));
  });
}

// Plain link logout (the Logout button uses the API instead).
app.get('/logout', (req, res) => {
  endSession(req, res);
  res.redirect('/login?loggedOut=1');
});

app.use(express.static(publicDir, { index: false }));

app.use((req, res) => {
  res.status(404).sendFile(path.join(pagesDir, '404.html'));
});

app.listen(PORT, () => {
  logger.info(`Automation Playground running at http://localhost:${PORT}`);
});
