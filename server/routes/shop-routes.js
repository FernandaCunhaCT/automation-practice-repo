import { Router } from 'express';
import { getState } from '../store.js';
import { CATEGORIES, TAX_RATE, SHIPPING_FLAT, FREE_SHIPPING_OVER } from '../seed.js';

export const shopRoutes = Router();

const SORTABLE = ['name', 'category', 'price', 'stock', 'rating'];

// GET /api/products?search=&category=&sort=price&order=asc&page=1&limit=10
shopRoutes.get('/products', (req, res) => {
  const { search = '', category = '', sort = 'id', order = 'asc' } = req.query;
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));

  let items = getState().products.filter(
    (product) =>
      product.name.toLowerCase().includes(String(search).toLowerCase()) &&
      (!category || product.category === category),
  );
  if (SORTABLE.includes(sort)) {
    const direction = order === 'desc' ? -1 : 1;
    items = [...items].sort((a, b) =>
      (a[sort] > b[sort] ? 1 : a[sort] < b[sort] ? -1 : 0) * direction,
    );
  }
  const total = items.length;
  res.json({
    items: items.slice((page - 1) * limit, page * limit),
    total,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(total / limit)),
    categories: CATEGORIES,
  });
});

shopRoutes.get('/products/:id', (req, res) => {
  const product = getState().products.find((p) => p.id === Number(req.params.id));
  if (!product) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }
  res.json({ product });
});

function cartSummary(username) {
  const { carts, products } = getState();
  const lines = carts[username].map((line) => {
    const product = products.find((p) => p.id === line.productId);
    return { ...line, name: product.name, price: product.price, lineTotal: round(product.price * line.quantity) };
  });
  const subtotal = round(lines.reduce((sum, line) => sum + line.lineTotal, 0));
  const shipping = subtotal === 0 || subtotal >= FREE_SHIPPING_OVER ? 0 : SHIPPING_FLAT;
  const tax = round(subtotal * TAX_RATE);
  return {
    items: lines,
    count: lines.reduce((sum, line) => sum + line.quantity, 0),
    subtotal,
    shipping,
    tax,
    total: round(subtotal + shipping + tax),
  };
}

function round(value) {
  return Math.round(value * 100) / 100;
}

shopRoutes.get('/cart', (req, res) => {
  res.json(cartSummary(req.user.username));
});

// POST /api/cart { productId, quantity }
shopRoutes.post('/cart', (req, res) => {
  const productId = Number(req.body?.productId);
  const quantity = Number(req.body?.quantity ?? 1);
  const product = getState().products.find((p) => p.id === productId);
  if (!product) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }
  if (!Number.isInteger(quantity) || quantity < 1) {
    res.status(400).json({ error: 'Quantity must be a whole number of at least 1.' });
    return;
  }
  const cart = getState().carts[req.user.username];
  const line = cart.find((l) => l.productId === productId);
  const newQuantity = (line?.quantity ?? 0) + quantity;
  if (newQuantity > product.stock) {
    res.status(400).json({ error: `Only ${product.stock} in stock.` });
    return;
  }
  if (line) line.quantity = newQuantity;
  else cart.push({ productId, quantity });
  res.status(201).json(cartSummary(req.user.username));
});

// PUT /api/cart/:productId { quantity }
shopRoutes.put('/cart/:productId', (req, res) => {
  const productId = Number(req.params.productId);
  const quantity = Number(req.body?.quantity);
  const cart = getState().carts[req.user.username];
  const line = cart.find((l) => l.productId === productId);
  const product = getState().products.find((p) => p.id === productId);
  if (!line || !product) {
    res.status(404).json({ error: 'That product is not in your cart.' });
    return;
  }
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > product.stock) {
    res.status(400).json({ error: `Quantity must be between 1 and ${product.stock}.` });
    return;
  }
  line.quantity = quantity;
  res.json(cartSummary(req.user.username));
});

shopRoutes.delete('/cart/:productId', (req, res) => {
  const { carts } = getState();
  carts[req.user.username] = carts[req.user.username].filter(
    (l) => l.productId !== Number(req.params.productId),
  );
  res.json(cartSummary(req.user.username));
});

// POST /api/orders { shipping: {...}, payment: {...} }
shopRoutes.post('/orders', (req, res) => {
  const summary = cartSummary(req.user.username);
  if (summary.count === 0) {
    res.status(400).json({ error: 'Your cart is empty.' });
    return;
  }
  const { shipping = {}, payment = {} } = req.body ?? {};
  const missing = ['fullName', 'address', 'city', 'zip', 'country'].filter((f) => !shipping[f]);
  if (missing.length) {
    res.status(400).json({ error: `Missing shipping fields: ${missing.join(', ')}.` });
    return;
  }
  if (!/^\d{16}$/.test(String(payment.cardNumber ?? '').replace(/\s/g, ''))) {
    res.status(400).json({ error: 'Card number must have 16 digits.' });
    return;
  }
  const state = getState();
  const order = {
    orderNumber: `ORD-${state.nextOrderNumber++}`,
    username: req.user.username,
    ...summary,
    shipping,
    createdAt: new Date().toISOString(),
  };
  state.orders.push(order);
  for (const line of summary.items) {
    state.products.find((p) => p.id === line.productId).stock -= line.quantity;
  }
  state.carts[req.user.username] = [];
  res.status(201).json({ order });
});

shopRoutes.get('/orders', (req, res) => {
  res.json({ orders: getState().orders.filter((o) => o.username === req.user.username) });
});
