// Products page: search, filter, sort, paginate and add to cart.
// All filter state is mirrored in the URL query string (e.g. /products?category=Books&sort=price&order=desc).
(async function () {
  await App.initLayout();

  const DEFAULTS = { search: '', category: '', sort: '', order: 'asc', page: 1, limit: 10 };
  const PAGE_SIZES = [5, 10, 20];
  const el = {
    search: document.getElementById('product-search'),
    category: document.getElementById('category-filter'),
    pageSize: document.getElementById('page-size'),
    clear: document.getElementById('clear-filters'),
    count: document.querySelector('[data-testid="result-count"]'),
    body: document.querySelector('[data-testid="products-body"]'),
    empty: document.querySelector('[data-testid="products-empty"]'),
    pagination: document.querySelector('[data-testid="pagination"]'),
    headers: document.querySelectorAll('th[data-sort]'),
  };

  let state = readStateFromUrl();
  let requestId = 0;
  let categoriesLoaded = false;
  let searchTimer = null;

  function readStateFromUrl() {
    const params = new URLSearchParams(window.location.search);
    const limit = Number(params.get('limit'));
    return {
      search: params.get('search') || '',
      category: params.get('category') || '',
      sort: params.get('sort') || '',
      order: params.get('order') === 'desc' ? 'desc' : 'asc',
      page: Math.max(1, Number(params.get('page')) || 1),
      limit: PAGE_SIZES.includes(limit) ? limit : DEFAULTS.limit,
    };
  }

  function writeStateToUrl() {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(state)) {
      if (value !== DEFAULTS[key] && value !== '') params.set(key, String(value));
    }
    if (!state.sort) params.delete('order');
    const query = params.toString();
    window.history.replaceState(null, '', query ? `/products?${query}` : '/products');
  }

  function syncControls() {
    if (el.search.value.trim() !== state.search) el.search.value = state.search;
    el.category.value = state.category;
    el.pageSize.value = String(state.limit);
    el.headers.forEach((th) => {
      const active = th.dataset.sort === state.sort;
      th.setAttribute('aria-sort', active ? (state.order === 'asc' ? 'ascending' : 'descending') : 'none');
      th.querySelector('.sort-icon').textContent = active ? (state.order === 'asc' ? '▲' : '▼') : '';
    });
  }

  function fillCategories(categories) {
    if (categoriesLoaded) return;
    categoriesLoaded = true;
    for (const name of categories) {
      const option = document.createElement('option');
      option.value = name;
      option.textContent = name;
      el.category.appendChild(option);
    }
  }

  function rowHtml(product) {
    const id = product.id;
    const name = App.escapeHtml(product.name);
    const action =
      product.stock === 0
        ? `<span class="out-of-stock" data-testid="out-of-stock-${id}">Out of stock</span>
           <button type="button" class="btn btn-small" disabled data-testid="add-to-cart-${id}">Add to cart</button>`
        : `<label class="visually-hidden" for="qty-${id}">Quantity for ${name}</label>
           <input type="number" id="qty-${id}" class="qty-input" min="1" max="${product.stock}" value="1"
             data-testid="quantity-${id}">
           <button type="button" class="btn btn-small btn-primary" data-testid="add-to-cart-${id}"
             data-add="${id}">Add to cart</button>`;
    return `<tr data-testid="product-row-${id}">
      <td data-testid="product-name-${id}">${name}</td>
      <td>${App.escapeHtml(product.category)}</td>
      <td data-testid="product-price-${id}">${App.formatPrice(product.price)}</td>
      <td data-testid="product-stock-${id}">${product.stock}</td>
      <td>${product.rating.toFixed(1)} ★</td>
      <td><div class="row row-tight">${action}</div></td>
    </tr>`;
  }

  function renderCount(data) {
    if (data.total === 0) {
      el.count.textContent = 'Showing 0 of 0 products';
      return;
    }
    const first = (data.page - 1) * data.limit + 1;
    const last = Math.min(data.page * data.limit, data.total);
    el.count.textContent = `Showing ${first}–${last} of ${data.total} products`;
  }

  function pageButton(label, page, options = {}) {
    const { disabled = false, current = false, testid } = options;
    return `<button type="button" class="btn btn-small${current ? ' btn-primary' : ''}"
      data-page-target="${page}" data-testid="${testid}"
      ${disabled ? 'disabled' : ''} ${current ? 'aria-current="page"' : ''}
      aria-label="${current ? `Page ${page}, current page` : label === String(page) ? `Page ${page}` : label}">${label}</button>`;
  }

  function renderPagination(data) {
    const parts = [pageButton('Previous', data.page - 1, { disabled: data.page <= 1, testid: 'pagination-prev' })];
    for (let page = 1; page <= data.totalPages; page += 1) {
      parts.push(pageButton(String(page), page, { current: page === data.page, testid: `pagination-page-${page}` }));
    }
    parts.push(pageButton('Next', data.page + 1, { disabled: data.page >= data.totalPages, testid: 'pagination-next' }));
    el.pagination.innerHTML = parts.join('');
  }

  function render(data) {
    el.body.innerHTML = data.items.map(rowHtml).join('');
    el.empty.classList.toggle('hidden', data.items.length > 0);
    renderCount(data);
    renderPagination(data);
  }

  async function load() {
    const id = ++requestId;
    writeStateToUrl();
    syncControls();
    const params = new URLSearchParams({
      search: state.search,
      category: state.category,
      sort: state.sort,
      order: state.order,
      page: String(state.page),
      limit: String(state.limit),
    });
    try {
      const data = await App.api('GET', `/api/products?${params}`);
      if (id !== requestId) return; // a newer request already started
      fillCategories(data.categories);
      el.category.value = state.category;
      if (state.page > data.totalPages) {
        state.page = data.totalPages; // deep link past the last page: jump to the last page
        await load();
        return;
      }
      render(data);
    } catch (error) {
      if (id === requestId) App.toast(error.message, 'error');
    }
  }

  function update(changes) {
    state = { ...state, page: 1, ...changes };
    load();
  }

  async function addToCart(button) {
    const id = Number(button.dataset.add);
    const input = document.getElementById(`qty-${id}`);
    const name = button.closest('tr').querySelector(`[data-testid="product-name-${id}"]`).textContent;
    button.disabled = true;
    try {
      await App.api('POST', '/api/cart', { productId: id, quantity: Number(input.value) });
      App.toast(`Added ${name} to cart`);
      await App.updateCartBadge();
    } catch (error) {
      App.toast(error.message, 'error');
    } finally {
      button.disabled = false;
    }
  }

  el.search.addEventListener('input', () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => update({ search: el.search.value.trim() }), 300);
  });
  el.category.addEventListener('change', () => update({ category: el.category.value }));
  el.pageSize.addEventListener('change', () => update({ limit: Number(el.pageSize.value) }));
  el.clear.addEventListener('click', () => {
    clearTimeout(searchTimer);
    state = { ...DEFAULTS };
    load();
    App.toast('Filters cleared');
  });
  el.headers.forEach((th) => {
    th.querySelector('button').addEventListener('click', () => {
      const sort = th.dataset.sort;
      const order = state.sort === sort && state.order === 'asc' ? 'desc' : 'asc';
      update({ sort, order });
    });
  });
  el.pagination.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-page-target]');
    if (!button || button.disabled) return;
    state = { ...state, page: Number(button.dataset.pageTarget) };
    load();
  });
  el.body.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-add]');
    if (button) addToCart(button);
  });

  await load();
})();
