// Central settings for the practice server.
// The port can be changed here, or with the PORT environment variable.
export const PORT = Number(process.env.PORT) || 4400;

// How long the "slow_user" waits before the login finishes (milliseconds).
export const SLOW_LOGIN_DELAY_MS = 3000;

// "Remember me" keeps the session cookie for this long.
export const REMEMBER_ME_DAYS = 7;

export const SESSION_COOKIE = 'playground_session';
