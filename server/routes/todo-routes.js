import { Router } from 'express';
import { getState } from '../store.js';

export const todoRoutes = Router();

const MAX_TITLE = 100;

function userTodos(req) {
  return getState().todos[req.user.username];
}

function validateTitle(title) {
  const clean = String(title ?? '').trim();
  if (!clean) return { error: 'Title is required.' };
  if (clean.length > MAX_TITLE) return { error: `Title must be ${MAX_TITLE} characters or less.` };
  return { title: clean };
}

// GET /api/todos?filter=all|active|completed
todoRoutes.get('/', (req, res) => {
  const { filter = 'all' } = req.query;
  const todos = userTodos(req).filter((todo) =>
    filter === 'active' ? !todo.completed : filter === 'completed' ? todo.completed : true,
  );
  res.json({ todos });
});

todoRoutes.get('/:id', (req, res) => {
  const todo = userTodos(req).find((t) => t.id === Number(req.params.id));
  if (!todo) {
    res.status(404).json({ error: 'To-do not found.' });
    return;
  }
  res.json({ todo });
});

// POST /api/todos { title }
todoRoutes.post('/', (req, res) => {
  const { title, error } = validateTitle(req.body?.title);
  if (error) {
    res.status(400).json({ error });
    return;
  }
  const state = getState();
  const todo = { id: state.nextTodoId++, title, completed: false, createdAt: new Date().toISOString() };
  userTodos(req).push(todo);
  res.status(201).json({ todo });
});

// PUT /api/todos/:id { title?, completed? }
todoRoutes.put('/:id', (req, res) => {
  const todo = userTodos(req).find((t) => t.id === Number(req.params.id));
  if (!todo) {
    res.status(404).json({ error: 'To-do not found.' });
    return;
  }
  if (req.body?.title !== undefined) {
    const { title, error } = validateTitle(req.body.title);
    if (error) {
      res.status(400).json({ error });
      return;
    }
    todo.title = title;
  }
  if (req.body?.completed !== undefined) todo.completed = Boolean(req.body.completed);
  res.json({ todo });
});

todoRoutes.delete('/completed', (req, res) => {
  const { todos } = getState();
  todos[req.user.username] = userTodos(req).filter((t) => !t.completed);
  res.json({ todos: todos[req.user.username] });
});

todoRoutes.delete('/:id', (req, res) => {
  const list = userTodos(req);
  const index = list.findIndex((t) => t.id === Number(req.params.id));
  if (index === -1) {
    res.status(404).json({ error: 'To-do not found.' });
    return;
  }
  list.splice(index, 1);
  res.status(204).end();
});
