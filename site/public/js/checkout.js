// Checkout page: a 3-step wizard (Shipping -> Payment -> Review) that places an order.
(async function () {
  await App.initLayout();

  // The API answers instantly, so the "Place order" spinner stays visible at least this long.
  const MIN_SPINNER_MS = 800;
  const $ = (testid) => document.querySelector(`[data-testid="${testid}"]`);
  const panels = document.querySelectorAll('[data-step]');
  const indicators = document.querySelectorAll('[data-step-indicator]');
  const shippingForm = $('step-shipping');
  const paymentForm = $('step-payment');
  const placeButton = $('place-order');

  const SHIPPING_RULES = {
    fullName: (v) => (v ? '' : 'Full name is required.'),
    address: (v) => (v ? '' : 'Address is required.'),
    city: (v) => (v ? '' : 'City is required.'),
    zip: (v) => (!v ? 'ZIP code is required.' : /^\d{5}$/.test(v) ? '' : 'ZIP code must be exactly 5 digits.'),
    country: (v) => (v ? '' : 'Please choose a country.'),
  };
  const PAYMENT_RULES = {
    cardName: (v) => (v ? '' : 'Name on card is required.'),
    cardNumber: (v) =>
      !v ? 'Card number is required.' : /^\d{16}$/.test(v.replace(/\s/g, '')) ? '' : 'Card number must have 16 digits.',
    expiry: (v) =>
      !v ? 'Expiry date is required.' : /^(0[1-9]|1[0-2])\/\d{2}$/.test(v) ? '' : 'Expiry must be in MM/YY format.',
    cvc: (v) => (!v ? 'CVC is required.' : /^\d{3}$/.test(v) ? '' : 'CVC must be exactly 3 digits.'),
  };

  function readForm(form, rules) {
    const values = {};
    for (const name of Object.keys(rules)) values[name] = form.elements[name].value.trim();
    return values;
  }

  // Shows inline errors; returns true when the form is valid and focuses the first invalid field otherwise.
  function validate(form, rules) {
    const values = readForm(form, rules);
    let firstInvalid = null;
    for (const [name, rule] of Object.entries(rules)) {
      const message = rule(values[name]);
      const input = form.elements[name];
      document.getElementById(`${name}-error`).textContent = message;
      input.closest('.field').classList.toggle('invalid', Boolean(message));
      input.setAttribute('aria-invalid', message ? 'true' : 'false');
      if (message && !firstInvalid) firstInvalid = input;
    }
    if (firstInvalid) firstInvalid.focus();
    return !firstInvalid;
  }

  function goToStep(step) {
    panels.forEach((panel) => panel.classList.toggle('hidden', Number(panel.dataset.step) !== step));
    indicators.forEach((item) => {
      const n = Number(item.dataset.stepIndicator);
      item.classList.toggle('done', n < step);
      if (n === step) item.setAttribute('aria-current', 'step');
      else item.removeAttribute('aria-current');
    });
    if (step === 3) renderReview();
  }

  function formatCardNumber(value) {
    const digits = value.replace(/\D/g, '').slice(0, 16);
    return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
  }

  function formatExpiry(value, deleting) {
    const digits = value.replace(/\D/g, '').slice(0, 4);
    if (digits.length >= 3 || (digits.length === 2 && !deleting)) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
    return digits;
  }

  function renderShippingReview() {
    const s = readForm(shippingForm, SHIPPING_RULES);
    $('review-shipping').innerHTML = `
      <div data-testid="review-full-name">${App.escapeHtml(s.fullName)}</div>
      <div data-testid="review-address">${App.escapeHtml(s.address)}</div>
      <div data-testid="review-city-zip">${App.escapeHtml(s.city)} ${App.escapeHtml(s.zip)}</div>
      <div data-testid="review-country">${App.escapeHtml(s.country)}</div>`;
    const p = readForm(paymentForm, PAYMENT_RULES);
    const last4 = p.cardNumber.replace(/\s/g, '').slice(-4);
    $('review-payment').innerHTML = `
      <div data-testid="review-card-name">${App.escapeHtml(p.cardName)}</div>
      <div data-testid="review-card-number">Card ending in ${App.escapeHtml(last4)}</div>`;
  }

  function totalRow(label, testid, value) {
    return `<div class="summary-row"><span>${label}</span><span data-testid="${testid}">${value}</span></div>`;
  }

  function renderCartReview(cart) {
    $('review-items').innerHTML = cart.items
      .map(
        (line) => `<li data-testid="review-item-${line.productId}">
          <span>${App.escapeHtml(line.name)} × ${line.quantity}</span>
          <span>${App.formatPrice(line.lineTotal)}</span></li>`,
      )
      .join('');
    $('review-totals').innerHTML = [
      totalRow('Subtotal', 'review-subtotal', App.formatPrice(cart.subtotal)),
      ...(cart.discount > 0
        ? [totalRow(`Discount (${App.escapeHtml(cart.promoCode)})`, 'review-discount', `-${App.formatPrice(cart.discount)}`)]
        : []),
      totalRow('Shipping', 'review-shipping-cost', cart.shipping === 0 ? 'FREE' : App.formatPrice(cart.shipping)),
      totalRow('Tax (8%)', 'review-tax', App.formatPrice(cart.tax)),
      `<div class="summary-row summary-total"><span>Total</span><span data-testid="review-total">${App.formatPrice(cart.total)}</span></div>`,
    ].join('');
  }

  async function renderReview() {
    renderShippingReview();
    $('order-error').classList.add('hidden');
    try {
      renderCartReview(await App.api('GET', '/api/cart'));
    } catch (error) {
      App.toast(error.message, 'error');
    }
  }

  function setSubmitting(isSubmitting) {
    placeButton.disabled = isSubmitting;
    placeButton.setAttribute('aria-busy', String(isSubmitting));
    $('place-order-spinner').classList.toggle('hidden', !isSubmitting);
    placeButton.querySelector('.label').textContent = isSubmitting ? 'Placing order…' : 'Place order';
  }

  function showConfirmation(order) {
    $('checkout-wizard').classList.add('hidden');
    $('order-number').textContent = order.orderNumber;
    $('order-total').textContent = App.formatPrice(order.total);
    $('order-confirmation').classList.remove('hidden');
    App.toast(`Order ${order.orderNumber} placed!`);
  }

  async function placeOrder() {
    setSubmitting(true);
    const body = {
      shipping: readForm(shippingForm, SHIPPING_RULES),
      payment: readForm(paymentForm, PAYMENT_RULES),
    };
    const minDelay = new Promise((resolve) => setTimeout(resolve, MIN_SPINNER_MS));
    try {
      const [{ order }] = await Promise.all([App.api('POST', '/api/orders', body), minDelay]);
      showConfirmation(order);
      await App.updateCartBadge();
    } catch (error) {
      await minDelay;
      $('order-error').textContent = error.message;
      $('order-error').classList.remove('hidden');
      App.toast(error.message, 'error');
      setSubmitting(false);
    }
  }

  function bindEvents() {
    shippingForm.addEventListener('submit', (event) => {
      event.preventDefault();
      if (validate(shippingForm, SHIPPING_RULES)) goToStep(2);
    });
    paymentForm.addEventListener('submit', (event) => {
      event.preventDefault();
      if (validate(paymentForm, PAYMENT_RULES)) goToStep(3);
    });
    document.querySelectorAll('[data-back], [data-edit]').forEach((button) => {
      button.addEventListener('click', () => goToStep(Number(button.dataset.back || button.dataset.edit)));
    });
    const cardNumber = paymentForm.elements.cardNumber;
    cardNumber.addEventListener('input', () => {
      cardNumber.value = formatCardNumber(cardNumber.value);
    });
    const expiry = paymentForm.elements.expiry;
    expiry.addEventListener('input', (event) => {
      expiry.value = formatExpiry(expiry.value, event.inputType?.startsWith('delete'));
    });
    placeButton.addEventListener('click', placeOrder);
  }

  async function init() {
    $('checkout-loading').classList.remove('hidden');
    try {
      const cart = await App.api('GET', '/api/cart');
      const isEmpty = cart.items.length === 0;
      $('checkout-empty').classList.toggle('hidden', !isEmpty);
      $('checkout-wizard').classList.toggle('hidden', isEmpty);
      if (!isEmpty) goToStep(1);
    } catch (error) {
      App.toast(error.message, 'error');
    } finally {
      $('checkout-loading').classList.add('hidden');
    }
  }

  bindEvents();
  await init();
})();
