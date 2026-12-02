// Tiny project logger. Use this instead of console.log so output is consistent.
function write(level, message) {
  const line = `[${new Date().toISOString()}] ${level.padEnd(5)} ${message}\n`;
  if (level === 'ERROR') {
    process.stderr.write(line);
  } else {
    process.stdout.write(line);
  }
}

export const logger = {
  info: (message) => write('INFO', message),
  warn: (message) => write('WARN', message),
  error: (message) => write('ERROR', message),
};
