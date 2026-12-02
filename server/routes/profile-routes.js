import { Router } from 'express';
import { getState, publicUser } from '../store.js';
import { requireApiAdmin } from '../auth.js';

export const profileRoutes = Router();

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// PUT /api/profile { name, email, phone, bio, theme, newsletter, avatar }
profileRoutes.put('/profile', (req, res) => {
  const { name, email, phone, bio, theme, newsletter, avatar } = req.body ?? {};
  if (name !== undefined && !String(name).trim()) {
    res.status(400).json({ error: 'Name is required.' });
    return;
  }
  if (email !== undefined && !EMAIL_PATTERN.test(String(email))) {
    res.status(400).json({ error: 'Please enter a valid email address.' });
    return;
  }
  if (theme !== undefined && !['light', 'dark'].includes(theme)) {
    res.status(400).json({ error: 'Theme must be light or dark.' });
    return;
  }
  const user = req.user;
  if (name !== undefined) user.name = String(name).trim();
  if (email !== undefined) user.email = String(email);
  if (phone !== undefined) user.phone = String(phone);
  if (bio !== undefined) user.bio = String(bio).slice(0, 200);
  if (theme !== undefined) user.theme = theme;
  if (newsletter !== undefined) user.newsletter = Boolean(newsletter);
  if (avatar !== undefined) user.avatar = avatar; // data URL or null
  res.json({ user: publicUser(user) });
});

// POST /api/profile/password { currentPassword, newPassword, confirmPassword }
profileRoutes.post('/profile/password', (req, res) => {
  const { currentPassword, newPassword, confirmPassword } = req.body ?? {};
  if (currentPassword !== req.user.password) {
    res.status(400).json({ error: 'Current password is incorrect.' });
    return;
  }
  if (!newPassword || String(newPassword).length < 8) {
    res.status(400).json({ error: 'New password must be at least 8 characters.' });
    return;
  }
  if (newPassword !== confirmPassword) {
    res.status(400).json({ error: 'Passwords do not match.' });
    return;
  }
  req.user.password = newPassword;
  res.json({ ok: true, message: 'Password changed.' });
});

// POST /api/profile/clear-data  ("danger zone": empties this user's to-dos and cart)
profileRoutes.post('/profile/clear-data', (req, res) => {
  const state = getState();
  state.todos[req.user.username] = [];
  state.carts[req.user.username] = [];
  res.json({ ok: true, message: 'Your to-dos and cart were cleared.' });
});

// GET /api/admin/users (admin only)
profileRoutes.get('/admin/users', requireApiAdmin, (req, res) => {
  res.json({ users: getState().users.map(publicUser) });
});
