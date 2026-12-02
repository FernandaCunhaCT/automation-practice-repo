// To-Do List page logic.
(function () {
  const FILTERS = ['all', 'active', 'completed'];
  const EMPTY_TEXT = {
    all: 'Nothing to do yet. Add your first to-do above!',
    active: 'No active to-dos. Everything is done! 🎉',
    completed: 'No completed to-dos yet.',
  };
  const $ = (testid) => document.querySelector(`[data-testid="${testid}"]`);
  const state = { todos: [], filter: 'all', loading: true };

  function readFilterFromHash() {
    const value = window.location.hash.replace('#', '');
    return FILTERS.includes(value) ? value : 'all';
  }

  function visibleTodos() {
    if (state.filter === 'active') return state.todos.filter((t) => !t.completed);
    if (state.filter === 'completed') return state.todos.filter((t) => t.completed);
    return state.todos;
  }

  function itemHtml(todo) {
    const title = App.escapeHtml(todo.title);
    return `
      <li class="todo-item${todo.completed ? ' completed' : ''}" data-id="${todo.id}" data-testid="todo-item-${todo.id}">
        <input type="checkbox" id="todo-check-${todo.id}" data-testid="todo-checkbox-${todo.id}"
               ${todo.completed ? 'checked' : ''} aria-label="Complete &quot;${title}&quot;">
        <span class="todo-title" data-testid="todo-title-${todo.id}" title="Double-click to edit">${title}</span>
        <button type="button" class="btn btn-small" data-action="edit" data-testid="todo-edit-${todo.id}"
                aria-label="Edit &quot;${title}&quot;">Edit</button>
        <button type="button" class="btn btn-small btn-danger" data-action="delete" data-testid="todo-delete-${todo.id}"
                aria-label="Delete &quot;${title}&quot;">Delete</button>
      </li>`;
  }

  function renderTabs() {
    document.querySelectorAll('[role="tab"]').forEach((tab) => {
      const selected = tab.dataset.filter === state.filter;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
    });
  }

  function render() {
    const shown = visibleTodos();
    $('todo-list').innerHTML = shown.map(itemHtml).join('');
    const empty = $('todo-empty');
    empty.textContent = EMPTY_TEXT[state.filter];
    empty.classList.toggle('hidden', shown.length > 0 || state.loading);
    $('todo-loading').classList.toggle('hidden', !state.loading);

    const left = state.todos.filter((t) => !t.completed).length;
    $('todo-count').textContent = `${left} ${left === 1 ? 'item' : 'items'} left`;
    $('clear-completed-button').disabled = !state.todos.some((t) => t.completed);
    renderTabs();
  }

  function replaceTodo(todo) {
    state.todos = state.todos.map((t) => (t.id === todo.id ? todo : t));
  }

  async function load() {
    try {
      const data = await App.api('GET', '/api/todos?filter=all');
      state.todos = data.todos;
    } catch (error) {
      App.toast(`Could not load to-dos: ${error.message}`, 'error');
    } finally {
      state.loading = false;
      render();
    }
  }

  function showAddError(message) {
    const input = $('todo-input');
    $('todo-error').textContent = message;
    input.classList.toggle('invalid', Boolean(message));
    input.setAttribute('aria-invalid', String(Boolean(message)));
  }

  async function addTodo(event) {
    event.preventDefault();
    const input = $('todo-input');
    try {
      const { todo } = await App.api('POST', '/api/todos', { title: input.value });
      state.todos.push(todo);
      input.value = '';
      showAddError('');
      render();
      App.toast('To-do added.');
    } catch (error) {
      // Validation errors are shown inline (not as a toast).
      showAddError(error.message);
    }
  }

  async function toggleTodo(id, completed) {
    try {
      const { todo } = await App.api('PUT', `/api/todos/${id}`, { completed });
      replaceTodo(todo);
      App.toast(completed ? 'To-do completed.' : 'To-do marked as active.');
    } catch (error) {
      App.toast(error.message, 'error');
    }
    render();
  }

  async function deleteTodo(id) {
    try {
      await App.api('DELETE', `/api/todos/${id}`);
      state.todos = state.todos.filter((t) => t.id !== id);
      render();
      App.toast('To-do deleted.');
    } catch (error) {
      App.toast(error.message, 'error');
    }
  }

  async function clearCompleted() {
    try {
      const data = await App.api('DELETE', '/api/todos/completed');
      state.todos = data.todos;
      render();
      App.toast('Completed to-dos cleared.');
    } catch (error) {
      App.toast(error.message, 'error');
    }
  }

  function startEdit(item) {
    if (item.classList.contains('editing')) return;
    const id = Number(item.dataset.id);
    const todo = state.todos.find((t) => t.id === id);
    item.classList.add('editing');
    item.innerHTML = `
      <label class="visually-hidden" for="todo-edit-input-${id}">Edit to-do</label>
      <input type="text" id="todo-edit-input-${id}" class="todo-input-grow"
             data-testid="todo-edit-input-${id}" value="${App.escapeHtml(todo.title)}">
      <button type="button" class="btn btn-small btn-primary" data-action="save" data-testid="todo-save-${id}">Save</button>
      <button type="button" class="btn btn-small" data-action="cancel" data-testid="todo-cancel-${id}">Cancel</button>
      <div class="field-error todo-edit-error" role="alert" data-testid="todo-edit-error-${id}"></div>`;
    const editInput = item.querySelector('input');
    editInput.focus();
    editInput.select();
  }

  async function saveEdit(item) {
    const id = Number(item.dataset.id);
    try {
      const { todo } = await App.api('PUT', `/api/todos/${id}`, { title: item.querySelector('input').value });
      replaceTodo(todo);
      render();
      App.toast('To-do updated.');
    } catch (error) {
      item.querySelector('.todo-edit-error').textContent = error.message;
    }
  }

  function onListClick(event) {
    const button = event.target.closest('button[data-action]');
    if (!button) return;
    const item = button.closest('.todo-item');
    const action = button.dataset.action;
    if (action === 'edit') startEdit(item);
    else if (action === 'delete') deleteTodo(Number(item.dataset.id));
    else if (action === 'save') saveEdit(item);
    else if (action === 'cancel') render();
  }

  function onListKeydown(event) {
    const item = event.target.closest('.todo-item.editing');
    if (!item || event.target.tagName !== 'INPUT') return;
    if (event.key === 'Enter') {
      event.preventDefault();
      saveEdit(item);
    } else if (event.key === 'Escape') {
      render();
    }
  }

  function bindList() {
    const list = $('todo-list');
    list.addEventListener('click', onListClick);
    list.addEventListener('keydown', onListKeydown);
    list.addEventListener('change', (event) => {
      if (event.target.type !== 'checkbox') return;
      toggleTodo(Number(event.target.closest('.todo-item').dataset.id), event.target.checked);
    });
    list.addEventListener('dblclick', (event) => {
      if (event.target.classList.contains('todo-title')) startEdit(event.target.closest('.todo-item'));
    });
  }

  // Tabs: click to select; Left/Right arrow keys move between tabs (ARIA tabs pattern).
  function bindTabs() {
    const tabs = [...document.querySelectorAll('[role="tab"]')];
    tabs.forEach((tab, index) => {
      tab.addEventListener('click', () => {
        state.filter = tab.dataset.filter;
        render();
        window.location.hash = tab.dataset.filter;
      });
      tab.addEventListener('keydown', (event) => {
        const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
        if (!step) return;
        const next = tabs[(index + step + tabs.length) % tabs.length];
        next.focus();
        next.click();
      });
    });
  }

  function bindControls() {
    $('todo-add-form').addEventListener('submit', addTodo);
    $('todo-input').addEventListener('input', () => showAddError(''));
    $('clear-completed-button').addEventListener('click', clearCompleted);
    bindTabs();
    window.addEventListener('hashchange', () => {
      state.filter = readFilterFromHash();
      render();
    });
  }

  async function start() {
    await App.initLayout();
    state.filter = readFilterFromHash();
    bindList();
    bindControls();
    render();
    await load();
  }

  start();
})();
