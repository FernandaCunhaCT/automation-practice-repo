// Endpoints used by the Forms and Dynamic Elements pages, plus the reset endpoint.
import { Router } from 'express';
import { reset } from '../store.js';
import { logger } from '../logger.js';

export const playgroundRoutes = Router();

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// POST /api/reset -> puts all data back to the seed state (does not log anyone out)
playgroundRoutes.post('/reset', (req, res) => {
  reset();
  logger.info('data reset to seed state');
  res.json({ ok: true, message: 'All data was reset.' });
});

// POST /api/forms -> echoes the submitted form back with a submission id
let submissionCounter = 0;
playgroundRoutes.post('/forms', (req, res) => {
  const data = req.body ?? {};
  const errors = {};
  if (!String(data.fullName ?? '').trim()) errors.fullName = 'Full name is required.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(data.email ?? ''))) errors.email = 'Please enter a valid email address.';
  if (!data.terms) errors.terms = 'You must accept the terms.';
  if (Object.keys(errors).length) {
    res.status(400).json({ error: 'Please fix the highlighted fields.', errors });
    return;
  }
  submissionCounter += 1;
  res.status(201).json({ submissionId: `SUB-${String(submissionCounter).padStart(4, '0')}`, data });
});

// GET /api/delayed?ms=2000 -> answers after a delay (max 10s)
playgroundRoutes.get('/delayed', async (req, res) => {
  const ms = Math.min(10000, Math.max(0, Number(req.query.ms) || 2000));
  await wait(ms);
  res.json({ message: `Loaded after ${ms} ms`, ms });
});

// GET /api/items?page=1 -> 10 items per page, 5 pages total (for infinite scroll)
playgroundRoutes.get('/items', async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const totalPages = 5;
  await wait(500);
  const items =
    page > totalPages
      ? []
      : Array.from({ length: 10 }, (_, i) => ({ id: (page - 1) * 10 + i + 1, label: `Item #${(page - 1) * 10 + i + 1}` }));
  res.json({ items, page, hasMore: page < totalPages });
});

// GET /api/flaky -> fails about 50% of the time (for learning about flaky tests and retries)
playgroundRoutes.get('/flaky', (req, res) => {
  if (Math.random() < 0.5) {
    res.status(500).json({ error: 'Random server error. Try again!' });
    return;
  }
  res.json({ message: 'Success this time!' });
});
