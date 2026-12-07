// In-memory "database". Data lives only while the server runs.
// reset() restores the seed data (used by POST /api/reset and on startup).
import { USERS, PRODUCTS, DEFAULT_TODOS } from './seed.js';

let state;

export function reset() {
  state = {
    users: structuredClone(USERS).map((user) => ({
      ...user,
      phone: '',
      bio: '',
      avatar: null,
      theme: 'light',
      newsletter: false,
    })),
    products: structuredClone(PRODUCTS),
    todos: {},
    carts: {},
    promoCodes: {}, // applied promo code per user (or null)
    orders: [],
    nextTodoId: 1,
    nextOrderNumber: 1001,
  };
  for (const user of state.users) {
    state.todos[user.username] = DEFAULT_TODOS.map((todo) => ({
      id: state.nextTodoId++,
      ...todo,
      createdAt: new Date().toISOString(),
    }));
    state.carts[user.username] = [];
    state.promoCodes[user.username] = null;
  }
}

export function getState() {
  return state;
}

export function findUser(username) {
  return state.users.find((user) => user.username === username);
}

export function publicUser(user) {
  const { password: _password, slow: _slow, ...rest } = user;
  return rest;
}

reset();
