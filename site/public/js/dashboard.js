// Dashboard page logic.
(async function () {
  const user = await App.initLayout();
  document.querySelector('[data-testid="welcome-message"]').textContent = `Welcome, ${user.name}!`;

  async function loadStats() {
    const [cart, todos, orders] = await Promise.all([
      App.api('GET', '/api/cart'),
      App.api('GET', '/api/todos?filter=active'),
      App.api('GET', '/api/orders'),
    ]);
    document.querySelector('[data-testid="stat-cart"]').textContent = cart.count;
    document.querySelector('[data-testid="stat-todos"]').textContent = todos.todos.length;
    document.querySelector('[data-testid="stat-orders"]').textContent = orders.orders.length;
  }

  document.querySelector('[data-testid="reset-data-button"]').addEventListener('click', async () => {
    // A native browser confirm dialog: good practice for handling dialogs in tests.
    if (!window.confirm('Reset all practice data?')) return;
    await App.api('POST', '/api/reset');
    App.toast('All data was reset.');
    await loadStats();
    await App.updateCartBadge();
  });

  await loadStats();
})();
