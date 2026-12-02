import { Router } from 'express';
import { SLOW_LOGIN_DELAY_MS } from '../config.js';
import { startSession, endSession, getSessionUser } from '../auth.js';
import { findUser, publicUser } from '../store.js';
import { logger } from '../logger.js';

export const authRoutes = Router();

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// POST /api/login  { username, password, rememberMe }
authRoutes.post('/login', async (req, res) => {
  const { username = '', password = '', rememberMe = false } = req.body ?? {};
  if (!username.trim()) {
    res.status(400).json({ error: 'Username is required.' });
    return;
  }
  if (!password) {
    res.status(400).json({ error: 'Password is required.' });
    return;
  }
  const user = findUser(username.trim());
  if (!user || user.password !== password) {
    res.status(401).json({ error: 'Invalid username or password.' });
    return;
  }
  if (user.locked) {
    res.status(403).json({ error: 'Sorry, this user has been locked out.' });
    return;
  }
  if (user.slow) await wait(SLOW_LOGIN_DELAY_MS);
  startSession(res, user.username, Boolean(rememberMe));
  logger.info(`login: ${user.username}`);
  res.json({ user: publicUser(user) });
});

// POST /api/logout
authRoutes.post('/logout', (req, res) => {
  endSession(req, res);
  res.json({ ok: true });
});

// GET /api/me  -> the logged-in user, or 401
authRoutes.get('/me', (req, res) => {
  const user = getSessionUser(req);
  if (!user) {
    res.status(401).json({ error: 'You must be logged in.' });
    return;
  }
  res.json({ user: publicUser(user) });
});
