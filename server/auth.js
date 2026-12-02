// Simple cookie-based sessions. Good enough for a practice site, NOT for production.
import crypto from 'node:crypto';
import { SESSION_COOKIE, REMEMBER_ME_DAYS } from './config.js';
import { findUser } from './store.js';

const sessions = new Map(); // token -> username

function parseCookies(header = '') {
  const cookies = {};
  for (const part of header.split(';')) {
    const [name, ...value] = part.trim().split('=');
    if (name) cookies[name] = decodeURIComponent(value.join('='));
  }
  return cookies;
}

export function getSessionUser(req) {
  const token = parseCookies(req.headers.cookie)[SESSION_COOKIE];
  const username = token ? sessions.get(token) : undefined;
  return username ? findUser(username) : undefined;
}

export function startSession(res, username, rememberMe) {
  const token = crypto.randomUUID();
  sessions.set(token, username);
  const options = { httpOnly: true, sameSite: 'lax', path: '/' };
  if (rememberMe) options.maxAge = REMEMBER_ME_DAYS * 24 * 60 * 60 * 1000;
  res.cookie(SESSION_COOKIE, token, options);
}

export function endSession(req, res) {
  const token = parseCookies(req.headers.cookie)[SESSION_COOKIE];
  if (token) sessions.delete(token);
  res.clearCookie(SESSION_COOKIE, { path: '/' });
}

// For API routes: answer 401 JSON when not logged in.
export function requireApiUser(req, res, next) {
  const user = getSessionUser(req);
  if (!user) {
    res.status(401).json({ error: 'You must be logged in.' });
    return;
  }
  req.user = user;
  next();
}

export function requireApiAdmin(req, res, next) {
  if (req.user?.role !== 'admin') {
    res.status(403).json({ error: 'Admins only.' });
    return;
  }
  next();
}
