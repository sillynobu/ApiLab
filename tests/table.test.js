import assert from 'node:assert/strict';
import test from 'node:test';
import { createPalette } from '../src/colors.js';
import {
  formatDuration,
  formatResponseTime,
  renderResultsTable,
} from '../src/table.js';

const plain = createPalette(false);
const colored = createPalette(true);

const sampleResults = [
  {
    url: 'https://api.example.com/users',
    outcome: 'http',
    status: 200,
    statusText: 'OK',
    durationMs: 120,
  },
  {
    url: 'https://api.example.com/old',
    outcome: 'http',
    status: 301,
    statusText: 'Moved Permanently',
    durationMs: 85,
  },
  {
    url: 'https://api.example.com/posts',
    outcome: 'http',
    status: 404,
    statusText: 'Not Found',
    durationMs: 85,
  },
  {
    url: 'https://api.example.com/error',
    outcome: 'http',
    status: 500,
    statusText: 'Internal Server Error',
    durationMs: 50,
  },
  {
    url: 'https://api.example.com/slow',
    outcome: 'timeout',
    status: null,
    statusText: '',
    durationMs: null,
  },
  {
    url: 'https://api.example.com/down',
    outcome: 'network',
    status: null,
    statusText: '',
    durationMs: null,
  },
];

test('formatResponseTime renders whole milliseconds or a dash', () => {
  assert.equal(formatResponseTime(120), '120ms');
  assert.equal(formatResponseTime(0), '0ms');
  assert.equal(formatResponseTime(12.6), '13ms');
  assert.equal(formatResponseTime(null), '-');
  assert.equal(formatResponseTime(undefined), '-');
  assert.equal(formatResponseTime(Number.NaN), '-');
  assert.equal(formatResponseTime(Number.POSITIVE_INFINITY), '-');
});

test('formatDuration switches from milliseconds to seconds at 1000ms', () => {
  assert.equal(formatDuration(0), '0ms');
  assert.equal(formatDuration(999), '999ms');
  assert.equal(formatDuration(1000), '1.00s');
  assert.equal(formatDuration(1540), '1.54s');
  assert.equal(formatDuration(60000), '60.00s');
  assert.equal(formatDuration(null), '-');
  assert.equal(formatDuration(Number.NaN), '-');
});

test('renderResultsTable draws the documented columns with compact rows', () => {
  const output = renderResultsTable(sampleResults, { colors: plain });
  const lines = output.split('\n');

  assert.equal(lines.length, 10);
  assert.ok(lines[0].startsWith('┌'));
  assert.ok(lines[1].includes('STATUS'));
  assert.ok(lines[1].includes('RESPONSE TIME'));
  assert.ok(lines[1].includes('API URL'));
  assert.equal(lines.filter((line) => line.includes('├')).length, 1);
  assert.ok(lines.at(-1).startsWith('└'));
  assert.equal(output.includes('\u001b['), false);

  for (const expected of [
    '200 OK',
    '120ms',
    'https://api.example.com/users',
    '301 Moved Permanently',
    '85ms',
    'https://api.example.com/old',
    '404 Not Found',
    'https://api.example.com/posts',
    '500 Internal Server Error',
    '50ms',
    'https://api.example.com/error',
    'TIMEOUT',
    'https://api.example.com/slow',
    'ERROR',
    'https://api.example.com/down',
  ]) {
    assert.ok(output.includes(expected), `table should include ${expected}`);
  }

  const timeoutLine = lines.find((line) => line.includes('TIMEOUT'));
  assert.ok(timeoutLine.includes('│             - │'));

  const okLine = lines.find((line) => line.includes('/users'));
  assert.match(okLine, /│ 200 OK\s+│\s+120ms │ https:\/\/api\.example\.com\/users\s+│/);
});

test('renderResultsTable uses green for 2xx, yellow for 3xx/4xx, and red for 5xx/failures', () => {
  const output = renderResultsTable(sampleResults, { colors: colored });
  const lines = output.split('\n');

  const lineFor = (needle) => lines.find((line) => line.includes(needle));

  assert.ok(lineFor('/users').includes('\u001b[32m200 OK\u001b[39m'));
  assert.ok(
    lineFor('/old').includes('\u001b[33m301 Moved Permanently\u001b[39m'),
  );
  assert.ok(lineFor('/posts').includes('\u001b[33m404 Not Found\u001b[39m'));
  assert.ok(
    lineFor('/error').includes(
      '\u001b[31m500 Internal Server Error\u001b[39m',
    ),
  );
  assert.ok(lineFor('/slow').includes('\u001b[31mTIMEOUT\u001b[39m'));
  assert.ok(lineFor('/down').includes('\u001b[31mERROR\u001b[39m'));

  // URLs stay uncolored so they can be selected and copied cleanly.
  assert.equal(output.includes('\u001b[32mhttps://'), false);
  assert.equal(output.includes('\u001b[33mhttps://'), false);
  assert.equal(output.includes('\u001b[31mhttps://'), false);
});

test('renderResultsTable sanitizes control characters in URLs', () => {
  const output = renderResultsTable(
    [
      {
        url: 'https://api.example.com/\u001b[31mred\nline',
        outcome: 'http',
        status: 200,
        statusText: 'OK',
        durationMs: 10,
      },
    ],
    { colors: plain },
  );

  assert.equal(output.includes('\u001b'), false);
  assert.ok(output.includes('https://api.example.com/ [31mred line'));
});

test('renderResultsTable validates its input', () => {
  assert.throws(() => renderResultsTable(null), TypeError);
});
