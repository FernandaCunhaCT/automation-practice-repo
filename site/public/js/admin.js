// Admin page logic: read-only users table with a text filter.
(function () {
  const $ = (testid) => document.querySelector(`[data-testid="${testid}"]`);
  let users = [];

  function rowHtml(user) {
    const status = user.locked
      ? '<span class="status status-locked" data-testid="user-status">Locked</span>'
      : '<span class="status status-active" data-testid="user-status">Active</span>';
    return `
      <tr data-testid="user-row-${App.escapeHtml(user.username)}">
        <td data-testid="user-username">${App.escapeHtml(user.username)}</td>
        <td data-testid="user-name">${App.escapeHtml(user.name)}</td>
        <td data-testid="user-email">${App.escapeHtml(user.email)}</td>
        <td data-testid="user-role">${App.escapeHtml(user.role)}</td>
        <td>${status}</td>
      </tr>`;
  }

  function matches(user, query) {
    const status = user.locked ? 'locked' : 'active';
    return [user.username, user.name, user.email, user.role, status]
      .some((value) => String(value ?? '').toLowerCase().includes(query));
  }

  function render() {
    const query = $('user-filter-input').value.trim().toLowerCase();
    const shown = users.filter((user) => matches(user, query));
    $('users-table-body').innerHTML = shown.map(rowHtml).join('');
    $('users-empty').classList.toggle('hidden', shown.length > 0);
    $('user-count').textContent = `Showing ${shown.length} of ${users.length} users`;
  }

  async function start() {
    await App.initLayout();
    $('user-filter-input').addEventListener('input', render);
    try {
      const data = await App.api('GET', '/api/admin/users');
      users = data.users;
      render();
    } catch (error) {
      $('user-count').textContent = 'Could not load users.';
      App.toast(`Could not load users: ${error.message}`, 'error');
    }
  }

  start();
})();
