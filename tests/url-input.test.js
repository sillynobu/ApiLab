import assert from 'node:assert/strict';
import test from 'node:test';
import {
  INVALID_REASONS,
  parseApiInput,
  parseApiUrl,
} from '../src/url-input.js';

test('accepts http and https URLs and trims surrounding whitespace', () => {
  assert.deepEqual(parseApiUrl('  https://api.example.com/users?page=2  '), {
    ok: true,
    url: 'https://api.example.com/users?page=2',
  });

  assert.deepEqual(parseApiUrl('\thttp://api.example.com/health\n'), {
    ok: true,
    url: 'http://api.example.com/health',
  });
});

test('normalizes scheme/host casing, default ports, origin slash, and fragments', () => {
  assert.deepEqual(
    parseApiUrl('HTTPS://API.EXAMPLE.COM:443/users#section'),
    { ok: true, url: 'https://api.example.com/users' },
  );

  assert.deepEqual(parseApiUrl('http://api.example.com'), {
    ok: true,
    url: 'http://api.example.com/',
  });

  assert.deepEqual(parseApiUrl('https://api.example.com:8443/v1/items'), {
    ok: true,
    url: 'https://api.example.com:8443/v1/items',
  });

  assert.deepEqual(
    parseApiUrl('https://api.example.com/users?page=2#top'),
    { ok: true, url: 'https://api.example.com/users?page=2' },
  );

  assert.deepEqual(parseApiUrl('http://[::1]:8080/health'), {
    ok: true,
    url: 'http://[::1]:8080/health',
  });
});

test('reports empty input separately from malformed input', () => {
  for (const value of ['', '   ', '\t\n', null, undefined]) {
    assert.deepEqual(parseApiUrl(value), {
      ok: false,
      reason: 'empty',
    });
  }
});

test('rejects malformed URLs', () => {
  const malformed = [
    'not-a-url',
    'api.example.com/users',
    'https://',
    'http://',
    'http://exa mple.com',
    'https://api.example.com/has space',
    'https://api.example.com/a https://api.example.com/b',
    'http://api.example.com:99999/',
    '://missing-scheme.example.com',
  ];

  for (const value of malformed) {
    assert.deepEqual(
      parseApiUrl(value),
      { ok: false, reason: INVALID_REASONS.MALFORMED },
      `expected malformed for ${JSON.stringify(value)}`,
    );
  }
});

test('rejects unsupported URL schemes', () => {
  const unsupported = [
    'ftp://api.example.com/file',
    'file:///etc/hosts',
    'ws://api.example.com/socket',
    'wss://api.example.com/socket',
    'javascript:alert(1)',
    'data:text/plain,hello',
    'mailto:someone@example.com',
  ];

  for (const value of unsupported) {
    assert.deepEqual(
      parseApiUrl(value),
      { ok: false, reason: INVALID_REASONS.UNSUPPORTED_SCHEME },
      `expected unsupported scheme for ${value}`,
    );
  }
});

test('rejects URLs containing embedded credentials without exposing them', () => {
  const withCredentials = [
    'https://user:secret@api.example.com/private',
    'http://user@api.example.com/',
    'https://:secret@api.example.com/',
  ];

  for (const value of withCredentials) {
    const result = parseApiUrl(value);
    assert.deepEqual(result, {
      ok: false,
      reason: INVALID_REASONS.CREDENTIALS,
    });
    assert.equal(JSON.stringify(result).includes('secret'), false);
  }
});

test('parseApiInput skips blank lines and leaves counters at zero when empty', () => {
  assert.deepEqual(parseApiInput([]), {
    urls: [],
    duplicates: 0,
    invalid: {
      malformed: 0,
      'unsupported-scheme': 0,
      credentials: 0,
    },
    invalidCount: 0,
  });

  assert.deepEqual(parseApiInput(['', '   ', '\t']), {
    urls: [],
    duplicates: 0,
    invalid: {
      malformed: 0,
      'unsupported-scheme': 0,
      credentials: 0,
    },
    invalidCount: 0,
  });
});

test('parseApiInput removes duplicates using normalized URLs and preserves order', () => {
  const result = parseApiInput([
    '  https://api.example.com/users  ',
    'HTTPS://API.EXAMPLE.COM:443/users#profile',
    'https://api.example.com/posts',
    'https://api.example.com/users?page=2',
    'https://api.example.com/users#other',
  ]);

  assert.deepEqual(result.urls, [
    'https://api.example.com/users',
    'https://api.example.com/posts',
    'https://api.example.com/users?page=2',
  ]);
  assert.equal(result.duplicates, 2);
  assert.equal(result.invalidCount, 0);
});

test('parseApiInput counts invalid lines by reason and keeps valid URLs', () => {
  const result = parseApiInput([
    'not a url',
    'https://api.example.com/ok',
    'ftp://api.example.com/file',
    'https://user:pass@api.example.com/private',
    'http://',
    'https://api.example.com/second',
    'not a url',
  ]);

  assert.deepEqual(result.urls, [
    'https://api.example.com/ok',
    'https://api.example.com/second',
  ]);
  assert.equal(result.duplicates, 0);
  assert.deepEqual(result.invalid, {
    malformed: 3,
    'unsupported-scheme': 1,
    credentials: 1,
  });
  assert.equal(result.invalidCount, 5);
});

test('parseApiInput returns no URLs when every line is invalid or blank', () => {
  const result = parseApiInput([
    '',
    'not-a-url',
    'ftp://api.example.com/file',
    'https://user:pass@api.example.com/',
  ]);

  assert.deepEqual(result.urls, []);
  assert.equal(result.invalidCount, 3);
  assert.equal(result.duplicates, 0);
});
