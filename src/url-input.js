export const INVALID_REASONS = Object.freeze({
  MALFORMED: 'malformed',
  UNSUPPORTED_SCHEME: 'unsupported-scheme',
  CREDENTIALS: 'credentials',
});

/**
 * Normalize and validate a single user-supplied URL.
 * Only http:// and https:// URLs without embedded credentials are accepted.
 * The fragment is removed because it is never sent in an HTTP request.
 */
export function parseApiUrl(rawInput) {
  const input = typeof rawInput === 'string' ? rawInput.trim() : '';

  if (input === '') {
    return { ok: false, reason: 'empty' };
  }

  if (/\s/.test(input)) {
    return { ok: false, reason: INVALID_REASONS.MALFORMED };
  }

  let parsed;
  try {
    parsed = new URL(input);
  } catch {
    return { ok: false, reason: INVALID_REASONS.MALFORMED };
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { ok: false, reason: INVALID_REASONS.UNSUPPORTED_SCHEME };
  }

  if (parsed.username !== '' || parsed.password !== '') {
    return { ok: false, reason: INVALID_REASONS.CREDENTIALS };
  }

  if (!parsed.hostname) {
    return { ok: false, reason: INVALID_REASONS.MALFORMED };
  }

  parsed.hash = '';

  return { ok: true, url: parsed.href };
}

/**
 * Validate, normalize, and de-duplicate raw input lines.
 * Blank lines are ignored; invalid lines are counted by reason without
 * retaining or echoing their contents.
 */
export function parseApiInput(lines) {
  const urls = [];
  const seen = new Set();
  const invalid = {
    [INVALID_REASONS.MALFORMED]: 0,
    [INVALID_REASONS.UNSUPPORTED_SCHEME]: 0,
    [INVALID_REASONS.CREDENTIALS]: 0,
  };

  let duplicates = 0;

  for (const line of lines) {
    const result = parseApiUrl(line);

    if (!result.ok) {
      if (result.reason !== 'empty') {
        invalid[result.reason] += 1;
      }
      continue;
    }

    if (seen.has(result.url)) {
      duplicates += 1;
      continue;
    }

    seen.add(result.url);
    urls.push(result.url);
  }

  const invalidCount =
    invalid[INVALID_REASONS.MALFORMED] +
    invalid[INVALID_REASONS.UNSUPPORTED_SCHEME] +
    invalid[INVALID_REASONS.CREDENTIALS];

  return { urls, duplicates, invalid, invalidCount };
}
