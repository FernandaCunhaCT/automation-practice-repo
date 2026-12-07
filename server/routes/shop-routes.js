import { Router } from 'express';
import { getState } from '../store.js';
import { CATEGORIES, TAX_RATE, SHIPPING_FLAT, FREE_SHIPPING_OVER } from '../seed.js';
import { logger } from '../logger.js';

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

// Promo codes (PLAY-101). Each code says how big its discount is and when it may be used.
const PROMO_CODES = {
  SAVE10: { discount: (subtotal) => subtotal * 0.1 },
  WELCOME5: { discount: () => 5, minSubtotal: 25 },
  FREESHIP: { discount: () => 0, freeShipping: true },
  EXPIRED20: { expired: true },
};

function normalizeCode(code) {
  return String(code ?? '').trim().toUpperCase();
}

// Returns an error message when `code` cannot be used with this subtotal, or '' when it can.
function promoError(code, subtotal) {
  const promo = PROMO_CODES[code];
  if (!code) return 'Please enter a promo code.';
  if (!promo) return 'Promo code not found.';
  if (promo.expired) return 'This promo code has expired.';
  if (subtotal === 0) return 'Your cart is empty.';
  if (promo.minSubtotal && subtotal < promo.minSubtotal) {
    return `This code needs a subtotal of at least $${promo.minSubtotal.toFixed(2)}.`;
  }
  return '';
}

function cartSummary(username) {
  const { carts, products, promoCodes } = getState();
  const lines = carts[username].map((line) => {
    const product = products.find((p) => p.id === line.productId);
    return { ...line, name: product.name, price: product.price, lineTotal: round(product.price * line.quantity) };
  });
  const subtotal = round(lines.reduce((sum, line) => sum + line.lineTotal, 0));

  // Drop the applied code when the cart no longer meets its rule (e.g. quantity lowered, cart emptied).
  let promoMessage = '';
  const applied = promoCodes[username];
  if (applied && promoError(applied, subtotal)) {
    promoCodes[username] = null;
    const promo = PROMO_CODES[applied];
    if (subtotal > 0 && promo?.minSubtotal) {
      promoMessage = `${applied} was removed: subtotal is below $${promo.minSubtotal.toFixed(2)}.`;
    }
    logger.info(`promo code ${applied} removed for ${username}`);
  }
  const promoCode = promoCodes[username];
  const promo = promoCode ? PROMO_CODES[promoCode] : null;

  const discount = promo ? round(Math.min(promo.discount(subtotal), subtotal)) : 0;
  const freeShipping = subtotal === 0 || subtotal >= FREE_SHIPPING_OVER || Boolean(promo?.freeShipping);
  const shipping = freeShipping ? 0 : SHIPPING_FLAT;
  // Tax and total are based on the price after the discount (PLAY-101).
  const discountedSubtotal = round(subtotal - discount);
  const tax = round(discountedSubtotal * TAX_RATE);
  return {
    items: lines,
    count: lines.reduce((sum, line) => sum + line.quantity, 0),
    subtotal,
    promoCode,
    discount,
    shipping,
    tax,
    total: round(discountedSubtotal + shipping + tax),
    ...(promoMessage && { promoMessage }),
  };
}

function round(value) {
  return Math.round(value * 100) / 100;
}

shopRoutes.get('/cart', (req, res) => {
  res.json(cartSummary(req.user.username));
});

// POST /api/cart/promo { code } – apply a promo code (replaces any code already applied)
// Defined before /cart/:productId so "promo" is not read as a product id.
shopRoutes.post('/cart/promo', (req, res) => {
  const username = req.user.username;
  const code = normalizeCode(req.body?.code);
  const error = promoError(code, cartSummary(username).subtotal);
  if (error) {
    res.status(code && !PROMO_CODES[code] ? 404 : 400).json({ error });
    return;
  }
  getState().promoCodes[username] = code;
  logger.info(`promo code ${code} applied for ${username}`);
  res.json({ ...cartSummary(username), message: `Promo code ${code} applied` });
});

// DELETE /api/cart/promo – remove the applied promo code
shopRoutes.delete('/cart/promo', (req, res) => {
  getState().promoCodes[req.user.username] = null;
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
  state.promoCodes[req.user.username] = null; // a code is used once, with this order
  res.status(201).json({ order });
});

shopRoutes.get('/orders', (req, res) => {
  res.json({ orders: getState().orders.filter((o) => o.username === req.user.username) });
});
