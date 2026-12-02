// Shared helpers used by every logged-in page. Exposed as window.App.
// Each page sets <body data-page="..."> and calls App.initLayout().
(function () {
  const NAV = [
    { page: 'dashboard', href: '/', label: 'Dashboard' },
    { page: 'forms', href: '/forms', label: 'Forms' },
    { page: 'products', href: '/products', label: 'Products' },
    { page: 'cart', href: '/cart', label: 'Cart' },
    { page: 'dynamic', href: '/dynamic', label: 'Dynamic' },
    { page: 'todos', href: '/todos', label: 'To-Dos' },
    { page: 'profile', href: '/profile', label: 'Profile' },
  ];

  let currentUser = null;

  // fetch wrapper: returns parsed JSON, throws Error(message) on failure.
  async function api(method, url, body) {
    const response = await fetch(url, {
      method,
      headers: body === undefined ? {} : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (response.status === 401 && !url.startsWith('/api/login')) {
      window.location.href = `/login?next=${encodeURIComponent(window.location.pathname)}`;
      throw new Error('Not logged in');
    }
    const data = response.status === 204 ? {} : await response.json();
    if (!response.ok) {
      const error = new Error(data.error || `Request failed (${response.status})`);
      error.details = data;
      throw error;
    }
    return data;
  }

  function toast(message, type = 'success') {
    let container = document.getElementById('toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toast-container';
      document.body.appendChild(container);
    }
    const element = document.createElement('div');
    element.className = `toast toast-${type}`;
    element.setAttribute('role', 'status');
    element.dataset.testid = 'toast';
    element.textContent = message;
    container.appendChild(element);
    setTimeout(() => element.remove(), 3000);
  }

  function formatPrice(value) {
    return `$${Number(value).toFixed(2)}`;
  }

  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = String(text ?? '');
    return div.innerHTML;
  }

  function applyTheme(theme) {
    document.documentElement.dataset.theme = theme === 'dark' ? 'dark' : 'light';
  }

  async function updateCartBadge() {
    const badge = document.querySelector('[data-testid="cart-badge"]');
    if (!badge) return;
    const cart = await api('GET', '/api/cart');
    badge.textContent = String(cart.count);
    badge.classList.toggle('hidden', cart.count === 0);
  }

  async function logout() {
    await api('POST', '/api/logout');
    window.location.href = '/login?loggedOut=1';
  }

  function renderHeader(user, activePage) {
    const header = document.getElementById('app-header');
    if (!header) return;
    const links = [...NAV];
    if (user.role === 'admin') links.push({ page: 'admin', href: '/admin', label: 'Admin' });
    header.className = 'app-header';
    header.innerHTML = `
      <div class="app-header-inner">
        <a class="brand" href="/" data-testid="brand-link">🧪 Automation Playground</a>
        <nav class="nav" aria-label="Main navigation" data-testid="main-nav">
          ${links
            .map(
              (link) => `<a href="${link.href}" data-testid="nav-${link.page}"
                class="${link.page === activePage ? 'active' : ''}"
                ${link.page === activePage ? 'aria-current="page"' : ''}>${link.label}${
                  link.page === 'cart' ? ' <span class="badge hidden" data-testid="cart-badge">0</span>' : ''
                }</a>`,
            )
            .join('')}
        </nav>
        <div class="user-area">
          <span data-testid="current-user">👤 ${escapeHtml(user.name)}</span>
          <button type="button" class="btn btn-small" data-testid="logout-button">Logout</button>
        </div>
      </div>`;
    header.querySelector('[data-testid="logout-button"]').addEventListener('click', logout);
  }

  // Loads the current user, draws the header and applies the theme. Returns the user.
  async function initLayout() {
    const { user } = await api('GET', '/api/me');
    currentUser = user;
    applyTheme(user.theme);
    renderHeader(user, document.body.dataset.page);
    updateCartBadge().catch(() => {});
    return user;
  }

  window.App = {
    api,
    toast,
    formatPrice,
    escapeHtml,
    applyTheme,
    updateCartBadge,
    initLayout,
    logout,
    get user() {
      return currentUser;
    },
  };
})();
