// Cart page: change quantities, remove items (custom confirm modal), show totals.
(async function () {
  await App.initLayout();

  const FREE_SHIPPING_OVER = 100;
  const el = {
    empty: document.querySelector('[data-testid="cart-empty"]'),
    content: document.querySelector('[data-testid="cart-content"]'),
    items: document.querySelector('[data-testid="cart-items"]'),
    hint: document.querySelector('[data-testid="free-shipping-hint"]'),
    checkout: document.querySelector('[data-testid="checkout-button"]'),
    modal: document.querySelector('[data-testid="remove-modal"]'),
    modalText: document.querySelector('[data-testid="remove-modal-text"]'),
    confirm: document.querySelector('[data-testid="remove-confirm"]'),
    cancel: document.getElementById('remove-cancel'),
    discountRow: document.getElementById('discount-row'),
    promoSection: document.querySelector('[data-testid="promo-section"]'),
    promoForm: document.getElementById('promo-form'),
    promoInput: document.querySelector('[data-testid="promo-input"]'),
    promoError: document.querySelector('[data-testid="promo-error"]'),
    promoAppliedBox: document.getElementById('promo-applied-box'),
    promoApplied: document.querySelector('[data-testid="promo-applied"]'),
    promoRemove: document.getElementById('promo-remove'),
  };

  let cart = null; // last good cart from the server (used to revert bad edits)
  let pendingRemove = null;
  let lastFocus = null;

  function setText(testid, text) {
    document.querySelector(`[data-testid="${testid}"]`).textContent = text;
  }

  function lineHtml(line) {
    const id = line.productId;
    const name = App.escapeHtml(line.name);
    return `<tr data-testid="cart-item-${id}">
      <td data-testid="cart-item-name-${id}">${name}</td>
      <td data-testid="cart-item-price-${id}">${App.formatPrice(line.price)}</td>
      <td>
        <label class="visually-hidden" for="cart-qty-${id}">Quantity for ${name}</label>
        <input type="number" id="cart-qty-${id}" class="qty-input" min="1" value="${line.quantity}"
          data-testid="cart-item-quantity-${id}" data-product-id="${id}">
      </td>
      <td data-testid="cart-item-total-${id}">${App.formatPrice(line.lineTotal)}</td>
      <td><button type="button" class="btn btn-small btn-danger" data-testid="remove-item-${id}"
        data-remove="${id}" aria-label="Remove ${name}">Remove</button></td>
    </tr>`;
  }

  function renderSummary(data) {
    const isEmpty = data.items.length === 0;
    setText('summary-items', String(data.count));
    setText('summary-subtotal', App.formatPrice(data.subtotal));
    el.discountRow.classList.toggle('hidden', !(data.discount > 0));
    setText('summary-discount', `-${App.formatPrice(data.discount)}`);
    setText('summary-shipping', data.shipping === 0 && !isEmpty ? 'FREE' : App.formatPrice(data.shipping));
    setText('summary-tax', App.formatPrice(data.tax));
    setText('summary-total', App.formatPrice(data.total));
    const missing = FREE_SHIPPING_OVER - data.subtotal;
    // The hint is only useful while shipping still costs something.
    el.hint.classList.toggle('hidden', isEmpty || missing <= 0 || data.shipping === 0);
    el.hint.textContent = missing > 0 ? `Add ${App.formatPrice(missing)} more for free shipping` : '';
    el.checkout.disabled = isEmpty;
    renderPromo(data);
  }

  // Promo code box: an input + Apply button, or "<CODE> applied" + Remove once a code is active.
  function renderPromo(data) {
    const hasCode = Boolean(data.promoCode);
    el.promoSection.classList.toggle('hidden', data.items.length === 0);
    el.promoForm.classList.toggle('hidden', hasCode);
    el.promoAppliedBox.classList.toggle('hidden', !hasCode);
    el.promoApplied.textContent = hasCode ? `${data.promoCode} applied` : '';
    if (data.promoMessage) App.toast(data.promoMessage, 'error');
  }

  function showPromoError(message) {
    el.promoError.textContent = message;
    el.promoInput.classList.toggle('invalid', Boolean(message));
    el.promoInput.setAttribute('aria-invalid', message ? 'true' : 'false');
  }

  async function applyPromo(event) {
    event.preventDefault();
    const code = el.promoInput.value;
    if (!code.trim()) {
      showPromoError('Please enter a promo code.');
      el.promoInput.focus();
      return;
    }
    try {
      const data = await App.api('POST', '/api/cart/promo', { code });
      showPromoError('');
      el.promoInput.value = '';
      render(data);
      App.toast(data.message);
      el.promoRemove.focus();
    } catch (error) {
      showPromoError(error.message);
      el.promoInput.focus();
    }
  }

  async function removePromo() {
    try {
      render(await App.api('DELETE', '/api/cart/promo'));
      App.toast('Promo code removed');
      el.promoInput.focus();
    } catch (error) {
      App.toast(error.message, 'error');
    }
  }

  function render(data) {
    cart = data;
    const isEmpty = data.items.length === 0;
    el.empty.classList.toggle('hidden', !isEmpty);
    el.content.classList.toggle('hidden', isEmpty);
    el.items.innerHTML = data.items.map(lineHtml).join('');
    renderSummary(data);
  }

  async function changeQuantity(input) {
    const id = Number(input.dataset.productId);
    const name = cart.items.find((line) => line.productId === id)?.name ?? 'item';
    try {
      const data = await App.api('PUT', `/api/cart/${id}`, { quantity: Number(input.value) });
      render(data);
      App.toast(`Updated quantity for ${name}`);
      await App.updateCartBadge();
    } catch (error) {
      App.toast(error.message, 'error');
      render(cart); // revert to the last good values
    }
  }

  function openModal(id) {
    const line = cart.items.find((item) => item.productId === id);
    if (!line) return;
    pendingRemove = line;
    lastFocus = document.activeElement;
    el.modalText.textContent = `Do you really want to remove "${line.name}" from your cart?`;
    el.modal.classList.remove('hidden');
    el.cancel.focus();
  }

  function closeModal() {
    el.modal.classList.add('hidden');
    pendingRemove = null;
    if (lastFocus && document.contains(lastFocus)) lastFocus.focus();
  }

  async function confirmRemove() {
    if (!pendingRemove) return;
    const { productId, name } = pendingRemove;
    closeModal();
    try {
      render(await App.api('DELETE', `/api/cart/${productId}`));
      App.toast(`Removed ${name} from cart`);
      await App.updateCartBadge();
    } catch (error) {
      App.toast(error.message, 'error');
    }
  }

  el.items.addEventListener('change', (event) => {
    if (event.target.matches('input[data-product-id]')) changeQuantity(event.target);
  });
  el.items.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-remove]');
    if (button) openModal(Number(button.dataset.remove));
  });
  el.confirm.addEventListener('click', confirmRemove);
  el.cancel.addEventListener('click', closeModal);
  el.modal.addEventListener('click', (event) => {
    if (event.target === el.modal) closeModal();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !el.modal.classList.contains('hidden')) closeModal();
  });
  el.promoForm.addEventListener('submit', applyPromo);
  el.promoRemove.addEventListener('click', removePromo);
  el.checkout.addEventListener('click', () => {
    window.location.href = '/checkout';
  });

  try {
    render(await App.api('GET', '/api/cart'));
  } catch (error) {
    App.toast(error.message, 'error');
  }
})();
