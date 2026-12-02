// Dynamic Elements page logic, part 1: waits, toggles, countdown, dialogs, modal, toast, hover menu.
// Part 2 (drag & drop, new window, infinite scroll, flaky, shadow DOM, keyboard) is in dynamic-extra.js.
(async function () {
  await App.initLayout();

  const $ = (testId) => document.querySelector(`[data-testid="${testId}"]`);

  // ---------- 1. Delayed content ----------
  function setupDelayed() {
    const button = $('load-content-button');
    const spinner = $('delayed-spinner');
    const output = $('delayed-content');
    button.addEventListener('click', async () => {
      button.disabled = true;
      output.textContent = '';
      spinner.classList.remove('hidden');
      try {
        const data = await App.api('GET', '/api/delayed?ms=2000');
        output.textContent = `Content loaded! (${data.message})`;
        App.toast('Content loaded.');
      } catch (error) {
        output.textContent = `Error: ${error.message}`;
        App.toast(error.message, 'error');
      } finally {
        spinner.classList.add('hidden');
        button.disabled = false;
      }
    });
  }

  // ---------- 2. Appearing element ----------
  function setupAppearing() {
    const container = $('appear-container');
    const status = $('appear-status');
    let count = 0;
    $('add-element-button').addEventListener('click', () => {
      count += 1;
      const number = count;
      const delay = 1000 + Math.floor(Math.random() * 2000);
      status.textContent = `Element #${number} is on its way...`;
      setTimeout(() => {
        const element = document.createElement('div');
        element.className = 'alert alert-success';
        element.dataset.testid = `appeared-element-${number}`;
        element.textContent = `I am new element #${number}`;
        container.appendChild(element);
        status.textContent = `Element #${number} appeared after ${(delay / 1000).toFixed(1)} s.`;
        App.toast(`Element #${number} appeared.`);
      }, delay);
    });
  }

  // ---------- 3. Show/hide and enable/disable ----------
  function setupToggles() {
    const visibilityButton = $('toggle-visibility-button');
    const target = $('toggle-target');
    visibilityButton.addEventListener('click', () => {
      const nowHidden = target.classList.toggle('hidden');
      visibilityButton.textContent = nowHidden ? 'Show box' : 'Hide box';
      visibilityButton.setAttribute('aria-expanded', String(!nowHidden));
      App.toast(nowHidden ? 'Box hidden.' : 'Box shown.');
    });

    const enableButton = $('toggle-enabled-button');
    const input = $('toggle-enabled-input');
    const action = $('toggle-enabled-action');
    const status = $('toggle-status');
    enableButton.addEventListener('click', () => {
      const enable = input.disabled;
      input.disabled = !enable;
      action.disabled = !enable;
      enableButton.textContent = enable ? 'Disable' : 'Enable';
      status.textContent = enable ? 'The input and the Send button are enabled.' : 'The input and the Send button are disabled.';
      App.toast(enable ? 'Controls enabled.' : 'Controls disabled.');
      if (enable) input.focus();
    });
    action.addEventListener('click', () => {
      const text = input.value.trim();
      status.textContent = text ? `Sent: ${text}` : 'Sent an empty message.';
      App.toast('Message sent.');
    });
  }

  // ---------- 4. Countdown ----------
  function setupCountdown() {
    const startButton = $('countdown-start-button');
    const button = $('countdown-button');
    const text = $('countdown-text');
    startButton.addEventListener('click', () => {
      let remaining = 5;
      startButton.disabled = true;
      button.disabled = true;
      text.textContent = `Ready in ${remaining} s...`;
      const timer = setInterval(() => {
        remaining -= 1;
        if (remaining > 0) {
          text.textContent = `Ready in ${remaining} s...`;
          return;
        }
        clearInterval(timer);
        button.disabled = false;
        startButton.disabled = false;
        text.textContent = 'Ready! The button is enabled.';
      }, 1000);
    });
    button.addEventListener('click', () => {
      text.textContent = 'You clicked the button in time. 🎉';
      App.toast('Countdown button clicked.');
    });
  }

  // ---------- 5. Native dialogs ----------
  function setupNativeDialogs() {
    const result = $('dialog-result');
    $('alert-button').addEventListener('click', () => {
      window.alert('Hello! This is a native alert.');
      result.textContent = 'You closed the alert.';
    });
    $('confirm-button').addEventListener('click', () => {
      const ok = window.confirm('Do you want to continue?');
      result.textContent = `You clicked: ${ok ? 'OK' : 'Cancel'}`;
    });
    $('prompt-button').addEventListener('click', () => {
      const answer = window.prompt('What is your name?', '');
      result.textContent = answer === null ? 'You cancelled the prompt.' : `You entered: ${answer}`;
    });
  }

  // ---------- 6. Custom modal ----------
  function setupModal() {
    const backdrop = $('modal-backdrop');
    const modal = $('modal');
    const openButton = $('open-modal-button');
    const result = $('modal-result');

    function close(message) {
      backdrop.classList.add('hidden');
      document.removeEventListener('keydown', onKeydown);
      result.textContent = message;
      openButton.focus();
    }

    function onKeydown(event) {
      if (event.key === 'Escape') {
        close('Modal closed with Escape.');
        return;
      }
      if (event.key !== 'Tab') return;
      // Keep keyboard focus inside the dialog.
      const focusable = [...modal.querySelectorAll('button')];
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    openButton.addEventListener('click', () => {
      backdrop.classList.remove('hidden');
      document.addEventListener('keydown', onKeydown);
      $('modal-confirm-button').focus();
      result.textContent = '';
    });
    $('modal-close-button').addEventListener('click', () => close('Modal closed with the Close button.'));
    $('modal-confirm-button').addEventListener('click', () => {
      close('You confirmed the modal.');
      App.toast('Action confirmed!');
    });
    backdrop.addEventListener('click', (event) => {
      if (event.target === backdrop) close('Modal closed by clicking outside.');
    });
  }

  // ---------- 7. Toast ----------
  function setupToast() {
    let count = 0;
    $('show-toast-button').addEventListener('click', () => {
      count += 1;
      App.toast(`Hello! This is toast #${count}.`);
    });
  }

  // ---------- 8. Hover menu ----------
  function setupHoverMenu() {
    const menu = $('hover-menu');
    const button = $('hover-menu-button');
    const result = $('hover-menu-result');
    const setOpen = (open) => {
      menu.classList.toggle('open', open);
      button.setAttribute('aria-expanded', String(open));
    };
    menu.addEventListener('mouseenter', () => setOpen(true));
    menu.addEventListener('mouseleave', () => setOpen(false));
    let suppressFocusOpen = false;
    menu.addEventListener('focusin', () => {
      if (!suppressFocusOpen) setOpen(true);
    });
    menu.addEventListener('focusout', (event) => {
      if (!menu.contains(event.relatedTarget)) setOpen(false);
    });
    menu.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        setOpen(false);
        suppressFocusOpen = true;
        button.focus();
        suppressFocusOpen = false;
      }
    });
    menu.querySelectorAll('[role="menuitem"]').forEach((item) => {
      item.addEventListener('click', () => {
        result.textContent = `You chose: ${item.textContent}`;
        App.toast(`Menu item "${item.textContent}" chosen.`);
        setOpen(false);
      });
    });
  }

  setupDelayed();
  setupAppearing();
  setupToggles();
  setupCountdown();
  setupNativeDialogs();
  setupModal();
  setupToast();
  setupHoverMenu();
})();
