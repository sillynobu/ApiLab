// Terminal escape sequences and bidirectional overrides must never reach the
// terminal from untrusted values such as remote HTTP reason phrases.
const UNSAFE_TERMINAL_CHARACTERS =
  /[\u0000-\u001F\u007F-\u009F\u202A-\u202E\u2066-\u2069]/g;

const MAX_STATUS_TEXT_LENGTH = 80;

export function sanitizeForTerminal(value) {
  return String(value ?? '')
    .replace(UNSAFE_TERMINAL_CHARACTERS, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function sanitizeStatusText(value) {
  return sanitizeForTerminal(value).slice(0, MAX_STATUS_TEXT_LENGTH);
}
