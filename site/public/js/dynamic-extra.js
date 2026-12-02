// Dynamic Elements page logic, part 2: drag & drop, new window, infinite scroll, flaky API,
// shadow DOM and keyboard. Part 1 is in dynamic.js (that file also draws the header).
(function () {
  const $ = (testId) => document.querySelector(`[data-testid="${testId}"]`);

  // ---------- 9. Drag & drop ----------
  const CARDS = { 1: 'Write a test', 2: 'Run the test', 3: 'Fix a bug' };
  const COLUMN_NAMES = { todo: 'To do', done: 'Done' };
  const board = { todo: [1, 2, 3], done: [] };

  function moveCard(id, toColumn, beforeId) {
    board.todo = board.todo.filter((cardId) => cardId !== id);
    board.done = board.done.filter((cardId) => cardId !== id);
    const list = board[toColumn];
    const index = beforeId ? list.indexOf(beforeId) : -1;
    if (index === -1) list.push(id);
    else list.splice(index, 0, id);
    renderBoard();
    App.toast(`"${CARDS[id]}" moved to ${COLUMN_NAMES[toColumn]}.`);
  }

  function cardHtml(id, column) {
    const target = column === 'todo' ? 'done' : 'todo';
    const label = `Move to ${COLUMN_NAMES[target]}`;
    return `<li class="dnd-card" draggable="true" data-id="${id}" data-testid="dnd-card-${id}">
      <span>${App.escapeHtml(CARDS[id])}</span>
      <button type="button" class="btn btn-small" data-move="${id}" data-target="${target}"
        aria-label="${label}: ${App.escapeHtml(CARDS[id])}" data-testid="dnd-move-${id}">${label}</button>
    </li>`;
  }

  function renderBoard() {
    Object.keys(board).forEach((column) => {
      const list = document.querySelector(`[data-column="${column}"] .dnd-list`);
      list.innerHTML = board[column].map((id) => cardHtml(id, column)).join('')
        || '<li class="dnd-empty muted">Drop cards here</li>';
    });
    const names = (column) => board[column].map((id) => CARDS[id]).join(', ') || '(empty)';
    $('dnd-state').textContent = `To do: ${names('todo')} | Done: ${names('done')}`;
  }

  // Finds the card the pointer is above, so a dropped card can be inserted before it.
  function cardBelowPointer(list, y) {
    const cards = [...list.querySelectorAll('.dnd-card:not(.dragging)')];
    const next = cards.find((card) => {
      const box = card.getBoundingClientRect();
      return y < box.top + box.height / 2;
    });
    return next ? Number(next.dataset.id) : null;
  }

  function setupDragDrop() {
    const section = $('section-drag-drop');
    section.addEventListener('dragstart', (event) => {
      const card = event.target.closest('.dnd-card');
      if (!card) return;
      card.classList.add('dragging');
      event.dataTransfer.setData('text/plain', card.dataset.id);
      event.dataTransfer.effectAllowed = 'move';
    });
    section.addEventListener('dragend', (event) => event.target.closest('.dnd-card')?.classList.remove('dragging'));
    section.querySelectorAll('.dnd-column').forEach((column) => {
      column.addEventListener('dragover', (event) => {
        event.preventDefault();
        column.classList.add('drag-over');
      });
      column.addEventListener('dragleave', () => column.classList.remove('drag-over'));
      column.addEventListener('drop', (event) => {
        event.preventDefault();
        column.classList.remove('drag-over');
        const id = Number(event.dataTransfer.getData('text/plain'));
        if (!CARDS[id]) return;
        const beforeId = cardBelowPointer(column.querySelector('.dnd-list'), event.clientY);
        moveCard(id, column.dataset.column, beforeId === id ? null : beforeId);
      });
    });
    section.addEventListener('click', (event) => {
      const button = event.target.closest('[data-move]');
      if (button) moveCard(Number(button.dataset.move), button.dataset.target, null);
    });
    renderBoard();
  }

  // ---------- 11. New window ----------
  function setupNewWindow() {
    $('new-window-button').addEventListener('click', () => {
      const popup = window.open('/static/new-tab.html', '_blank', 'popup,width=640,height=480');
      if (popup) App.toast('New window opened.');
      else App.toast('The browser blocked the pop-up window.', 'error');
    });
    $('new-tab-link').addEventListener('click', () => App.toast('New tab opened.'));
  }

  // ---------- 12. Infinite scroll ----------
  function setupInfiniteScroll() {
    const box = $('scroll-box');
    const list = $('scroll-list');
    const loading = $('scroll-loading');
    const end = $('scroll-end');
    const state = { page: 0, loading: false, hasMore: true, count: 0 };

    async function loadNext() {
      if (state.loading || !state.hasMore) return;
      state.loading = true;
      loading.classList.remove('hidden');
      try {
        const data = await App.api('GET', `/api/items?page=${state.page + 1}`);
        state.page = data.page;
        state.hasMore = data.hasMore;
        list.insertAdjacentHTML('beforeend', data.items
          .map((item) => `<li data-testid="item-${item.id}">${App.escapeHtml(item.label)}</li>`).join(''));
        state.count += data.items.length;
        $('scroll-count').textContent = `Loaded ${state.count} items`;
      } catch (error) {
        App.toast(`Could not load items: ${error.message}`, 'error');
      } finally {
        state.loading = false;
        loading.classList.add('hidden');
      }
      if (!state.hasMore) end.classList.remove('hidden');
      else if (box.scrollHeight <= box.clientHeight) loadNext();
    }

    box.addEventListener('scroll', () => {
      if (box.scrollTop + box.clientHeight >= box.scrollHeight - 20) loadNext();
    });
    loadNext();
  }

  // ---------- 13. Flaky request ----------
  function setupFlaky() {
    const button = $('flaky-button');
    const result = $('flaky-result');
    let attempts = 0;
    button.addEventListener('click', async () => {
      attempts += 1;
      $('flaky-attempts').textContent = String(attempts);
      button.disabled = true;
      result.textContent = 'Calling...';
      try {
        const data = await App.api('GET', '/api/flaky');
        result.textContent = `Success: ${data.message}`;
        result.dataset.status = 'success';
        App.toast('Flaky API succeeded.');
      } catch (error) {
        result.textContent = `Error: ${error.message}`;
        result.dataset.status = 'error';
        App.toast('Flaky API failed.', 'error');
      } finally {
        button.disabled = false;
      }
    });
  }

  // ---------- 14. Shadow DOM ----------
  class ShadowCounter extends HTMLElement {
    connectedCallback() {
      if (this.shadowRoot) return;
      const root = this.attachShadow({ mode: 'open' });
      root.innerHTML = `
        <style>
          .box { border: 1px dashed var(--border); border-radius: 8px; padding: 12px; }
          button { font: inherit; padding: 6px 12px; border-radius: 8px; border: 1px solid var(--primary);
            background: var(--primary); color: var(--primary-text); cursor: pointer; }
        </style>
        <div class="box">
          <p data-testid="shadow-text">I live inside a shadow root. Clicked 0 times.</p>
          <button type="button" data-testid="shadow-button">Shadow button</button>
        </div>`;
      let clicks = 0;
      root.querySelector('button').addEventListener('click', () => {
        clicks += 1;
        root.querySelector('[data-testid="shadow-text"]').textContent =
          `I live inside a shadow root. Clicked ${clicks} ${clicks === 1 ? 'time' : 'times'}.`;
        App.toast('Shadow button clicked.');
      });
    }
  }
  if (!customElements.get('shadow-counter')) customElements.define('shadow-counter', ShadowCounter);

  // ---------- 15. Keyboard ----------
  function describeKey(event) {
    const modifiers = [];
    if (event.ctrlKey) modifiers.push('Control');
    if (event.metaKey) modifiers.push('Meta');
    if (event.altKey) modifiers.push('Alt');
    if (event.shiftKey) modifiers.push('Shift');
    const key = event.key === ' ' ? 'Space' : event.key;
    const combo = modifiers.includes(key) ? modifiers : [...modifiers, key];
    return { modifiers, combo: combo.join('+') };
  }

  function setupKeyboard() {
    $('keyboard-input').addEventListener('keydown', (event) => {
      const { modifiers, combo } = describeKey(event);
      $('keyboard-last-key').textContent = `Last key: ${combo}`;
      $('keyboard-modifiers').textContent = `Modifiers: ${modifiers.length ? modifiers.join(', ') : 'none'}`;
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        const name = event.metaKey ? 'Cmd+K' : 'Ctrl+K';
        $('keyboard-shortcut').textContent = `Shortcut ${name} detected!`;
        App.toast(`Shortcut ${name} detected.`);
      }
    });
  }

  setupDragDrop();
  setupNewWindow();
  setupInfiniteScroll();
  setupFlaky();
  setupKeyboard();
})();
