// Login page logic.
(function () {
  const form = document.getElementById('login-form');
  const username = document.getElementById('username');
  const password = document.getElementById('password');
  const rememberMe = document.getElementById('remember-me');
  const button = document.getElementById('login-button');
  const errorBox = document.getElementById('login-error');
  const toggle = document.getElementById('toggle-password');
  const params = new URLSearchParams(window.location.search);

  if (params.get('loggedOut')) {
    document.getElementById('logout-message').classList.remove('hidden');
  }

  function showError(message) {
    errorBox.textContent = message;
    errorBox.classList.remove('hidden');
  }

  toggle.addEventListener('click', () => {
    const show = password.type === 'password';
    password.type = show ? 'text' : 'password';
    toggle.textContent = show ? 'Hide' : 'Show';
    toggle.setAttribute('aria-pressed', String(show));
    toggle.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    errorBox.classList.add('hidden');
    username.classList.toggle('invalid', !username.value.trim());
    password.classList.toggle('invalid', !password.value);
    if (!username.value.trim()) {
      showError('Username is required.');
      username.focus();
      return;
    }
    if (!password.value) {
      showError('Password is required.');
      password.focus();
      return;
    }

    button.disabled = true;
    button.innerHTML = '<span class="spinner" data-testid="login-spinner"></span> Logging in…';
    try {
      const response = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: username.value,
          password: password.value,
          rememberMe: rememberMe.checked,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      const next = params.get('next');
      window.location.href = next && next.startsWith('/') ? next : '/';
    } catch (error) {
      showError(error.message || 'Login failed.');
      button.disabled = false;
      button.textContent = 'Log in';
    }
  });
})();
