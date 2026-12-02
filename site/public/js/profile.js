// Profile & Settings page logic. Each card on the page has its own init function.
(function () {
  const MAX_AVATAR_BYTES = 1024 * 1024;
  const $ = (testid) => document.querySelector(`[data-testid="${testid}"]`);
  const byId = (id) => document.getElementById(id);
  let user = null;

  // ---------- Profile details ----------
  const DETAIL_FIELDS = ['name', 'email', 'phone', 'bio'];

  function readDetails() {
    const values = {};
    DETAIL_FIELDS.forEach((key) => {
      values[key] = byId(`profile-${key}`).value;
    });
    values.newsletter = byId('profile-newsletter').checked;
    return values;
  }

  function savedDetails() {
    const values = {};
    DETAIL_FIELDS.forEach((key) => {
      values[key] = user[key] ?? '';
    });
    values.newsletter = Boolean(user.newsletter);
    return values;
  }

  function onDetailsChange() {
    const current = readDetails();
    const saved = savedDetails();
    $('profile-save-button').disabled = !Object.keys(current).some((key) => current[key] !== saved[key]);
    $('profile-bio-count').textContent = `${current.bio.length} / 200`;
  }

  function fillDetails() {
    const saved = savedDetails();
    byId('profile-username').value = user.username;
    DETAIL_FIELDS.forEach((key) => {
      byId(`profile-${key}`).value = saved[key];
    });
    byId('profile-newsletter').checked = saved.newsletter;
    onDetailsChange();
  }

  function showDetailsError(message) {
    const box = $('profile-error');
    box.textContent = message;
    box.classList.toggle('hidden', !message);
  }

  async function saveDetails(event) {
    event.preventDefault();
    showDetailsError('');
    try {
      const data = await App.api('PUT', '/api/profile', readDetails());
      user = data.user;
      fillDetails();
      const nameLabel = $('current-user');
      if (nameLabel) nameLabel.textContent = `👤 ${user.name}`;
      App.toast('Profile saved.');
    } catch (error) {
      showDetailsError(error.message);
    }
  }

  function initDetails() {
    const form = byId('profile-form');
    form.addEventListener('input', onDetailsChange);
    form.addEventListener('change', onDetailsChange);
    form.addEventListener('submit', saveDetails);
    fillDetails();
  }

  // ---------- Avatar ----------
  function showAvatar(dataUrl) {
    const preview = $('avatar-preview');
    preview.classList.toggle('hidden', !dataUrl);
    $('avatar-placeholder').classList.toggle('hidden', Boolean(dataUrl));
    if (dataUrl) preview.src = dataUrl;
    else preview.removeAttribute('src');
    $('avatar-remove-button').disabled = !dataUrl;
  }

  function readAsDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error('Could not read the file.'));
      reader.readAsDataURL(file);
    });
  }

  async function saveAvatar(avatar, message) {
    try {
      const data = await App.api('PUT', '/api/profile', { avatar });
      user = data.user;
      showAvatar(user.avatar);
      App.toast(message);
    } catch (error) {
      $('avatar-error').textContent = error.message;
    }
  }

  function avatarProblem(file) {
    if (!file.type.startsWith('image/')) return 'Please choose an image file (PNG, JPG, GIF…).';
    if (file.size > MAX_AVATAR_BYTES) return 'The image is too large. Maximum size is 1 MB.';
    return '';
  }

  async function onAvatarChosen() {
    const input = $('avatar-input');
    const file = input.files[0];
    $('avatar-error').textContent = '';
    if (!file) return;
    const problem = avatarProblem(file);
    if (problem) $('avatar-error').textContent = problem;
    else await saveAvatar(await readAsDataUrl(file), 'Avatar updated.');
    input.value = '';
  }

  function initAvatar() {
    $('avatar-input').addEventListener('change', onAvatarChosen);
    $('avatar-remove-button').addEventListener('click', () => {
      $('avatar-error').textContent = '';
      saveAvatar(null, 'Avatar removed.');
    });
    showAvatar(user.avatar);
  }

  // ---------- Appearance ----------
  async function onDarkModeChange(event) {
    const toggle = event.target;
    const theme = toggle.checked ? 'dark' : 'light';
    App.applyTheme(theme);
    try {
      const data = await App.api('PUT', '/api/profile', { theme });
      user = data.user;
      App.toast(theme === 'dark' ? 'Dark mode on.' : 'Dark mode off.');
    } catch (error) {
      toggle.checked = !toggle.checked;
      App.applyTheme(toggle.checked ? 'dark' : 'light');
      App.toast(error.message, 'error');
    }
  }

  function initAppearance() {
    const toggle = byId('dark-mode');
    toggle.checked = user.theme === 'dark';
    toggle.addEventListener('change', onDarkModeChange);
  }

  // ---------- Change password ----------
  function updatePasswordRules() {
    const newValue = byId('new-password').value;
    const rules = {
      length: newValue.length >= 8,
      match: newValue.length > 0 && newValue === byId('confirm-password').value,
    };
    Object.entries(rules).forEach(([rule, met]) => {
      const item = document.querySelector(`[data-rule="${rule}"]`);
      item.dataset.met = String(met);
      item.classList.toggle('met', met);
    });
  }

  function showPasswordAlert(message, type) {
    const box = $('password-alert');
    box.textContent = message;
    box.className = `alert alert-${type}`;
  }

  function togglePasswordVisibility(button) {
    const target = byId(button.dataset.toggle);
    const show = target.type === 'password';
    target.type = show ? 'text' : 'password';
    button.textContent = show ? 'Hide' : 'Show';
    button.setAttribute('aria-pressed', String(show));
    const label = button.getAttribute('aria-label').replace(/^(Show|Hide)/, show ? 'Hide' : 'Show');
    button.setAttribute('aria-label', label);
  }

  async function changePassword(event) {
    event.preventDefault();
    const form = event.target;
    try {
      const data = await App.api('POST', '/api/profile/password', {
        currentPassword: byId('current-password').value,
        newPassword: byId('new-password').value,
        confirmPassword: byId('confirm-password').value,
      });
      form.reset();
      updatePasswordRules();
      showPasswordAlert(`${data.message} Use your new password next time you log in.`, 'success');
      App.toast('Password changed.');
    } catch (error) {
      showPasswordAlert(error.message, 'error');
    }
  }

  function initPassword() {
    const form = byId('password-form');
    form.querySelectorAll('[data-toggle]').forEach((button) => {
      button.addEventListener('click', () => togglePasswordVisibility(button));
    });
    form.addEventListener('input', updatePasswordRules);
    form.addEventListener('submit', changePassword);
  }

  // ---------- Danger zone ----------
  function openClearModal() {
    $('clear-data-confirm-input').value = '';
    $('clear-data-confirm').disabled = true;
    $('clear-data-modal').classList.remove('hidden');
    $('clear-data-confirm-input').focus();
  }

  function closeClearModal() {
    $('clear-data-modal').classList.add('hidden');
    $('clear-data-button').focus();
  }

  async function confirmClearData() {
    try {
      const data = await App.api('POST', '/api/profile/clear-data');
      closeClearModal();
      App.toast(data.message);
      await App.updateCartBadge();
    } catch (error) {
      App.toast(error.message, 'error');
    }
  }

  function initDangerZone() {
    $('clear-data-button').addEventListener('click', openClearModal);
    $('clear-data-cancel').addEventListener('click', closeClearModal);
    $('clear-data-modal').addEventListener('keydown', (event) => {
      if (event.key === 'Escape') closeClearModal();
    });
    $('clear-data-confirm-input').addEventListener('input', (event) => {
      $('clear-data-confirm').disabled = event.target.value !== 'DELETE';
    });
    $('clear-data-confirm').addEventListener('click', confirmClearData);
  }

  async function start() {
    user = await App.initLayout();
    initDetails();
    initAvatar();
    initAppearance();
    initPassword();
    initDangerZone();
  }

  start();
})();
