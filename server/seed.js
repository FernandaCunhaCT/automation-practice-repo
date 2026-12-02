// Starting data for the practice site. Everything here is FAKE test data.
// Calling POST /api/reset puts the site back to exactly this state.

export const USERS = [
  {
    username: 'standard_user',
    password: 'practice123',
    name: 'Sam Standard',
    email: 'sam@example.test',
    role: 'user',
    locked: false,
    slow: false,
  },
  {
    username: 'locked_user',
    password: 'practice123',
    name: 'Lou Locked',
    email: 'lou@example.test',
    role: 'user',
    locked: true,
    slow: false,
  },
  {
    username: 'slow_user',
    password: 'practice123',
    name: 'Sly Slow',
    email: 'sly@example.test',
    role: 'user',
    locked: false,
    slow: true,
  },
  {
    username: 'admin',
    password: 'admin123',
    name: 'Ada Admin',
    email: 'ada@example.test',
    role: 'admin',
    locked: false,
    slow: false,
  },
];

export const CATEGORIES = ['Electronics', 'Books', 'Home', 'Sports', 'Toys'];

const PRODUCT_NAMES = {
  Electronics: ['Wireless Mouse', 'Mechanical Keyboard', 'USB-C Hub', 'Noise Cancelling Headphones', 'Webcam HD', 'Portable Charger'],
  Books: ['Testing for Beginners', 'The Pragmatic Tester', 'Clean Selectors', 'Async Adventures', 'Bug Hunting 101', 'API Patterns'],
  Home: ['Ceramic Mug', 'Desk Lamp', 'Plant Pot', 'Wall Clock', 'Throw Blanket', 'Coffee Grinder'],
  Sports: ['Yoga Mat', 'Water Bottle', 'Jump Rope', 'Running Cap', 'Resistance Bands', 'Tennis Balls'],
  Toys: ['Puzzle Cube', 'Building Blocks', 'Toy Robot', 'Kite', 'Board Game', 'Plush Bear'],
};

// Prices are fixed (not random) so tests can check exact values.
const BASE_PRICES = [12.99, 89.5, 34.0, 149.99, 59.95, 24.5];

export const PRODUCTS = CATEGORIES.flatMap((category, categoryIndex) =>
  PRODUCT_NAMES[category].map((name, index) => {
    const id = categoryIndex * 6 + index + 1;
    return {
      id,
      name,
      category,
      price: Number((BASE_PRICES[index] + categoryIndex * 2).toFixed(2)),
      stock: (id * 7) % 25, // some products end up with 0 stock (out of stock)
      rating: Number((3 + ((id * 3) % 20) / 10).toFixed(1)),
      description: `A practice ${name.toLowerCase()} in the ${category} category.`,
    };
  }),
);

export const DEFAULT_TODOS = [
  { title: 'Learn what a locator is', completed: true },
  { title: 'Write my first Playwright test', completed: false },
  { title: 'Ask Claude Code to explain a failing test', completed: false },
];

export const TAX_RATE = 0.08;
export const SHIPPING_FLAT = 5.0;
export const FREE_SHIPPING_OVER = 100;
