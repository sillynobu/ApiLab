import assert from 'node:assert/strict';
import test from 'node:test';
import {
  formatSkipNotices,
  formatSummary,
  renderBanner,
} from '../src/cli.js';
import { createPalette } from '../src/colors.js';
import { parseApiInput } from '../src/url-input.js';

const plain = createPalette(false);
const colored = createPalette(true);
const stripAnsi = (text) => text.replace(/\u001b\[[0-9;]*m/g, '');

test('renderBanner draws a fixed-width welcome banner with and without color', () => {
  const output = renderBanner(plain);
  const lines = output.split('\n');

  assert.equal(lines.length, 4);
  for (const line of lines) {
    assert.equal(line.length, 48, `unexpected banner width: ${line}`);
  }
  assert.ok(lines[1].includes('ApiLab'));
  assert.ok(lines[2].includes('Interactive API testing in your terminal'));
  assert.ok(lines[0].startsWith('┌'));
  assert.ok(lines[3].startsWith('└'));
  assert.equal(output.includes('\u001b['), false);

  const coloredOutput = renderBanner(colored);
  assert.ok(coloredOutput.includes('\u001b[36m'));
  assert.equal(stripAnsi(coloredOutput), output);
});

test('formatSkipNotices builds singular and plural notices without echoing URLs', () => {
  assert.deepEqual(formatSkipNotices(parseApiInput([])), []);
  assert.deepEqual(
    formatSkipNotices(parseApiInput(['https://api.example.com/ok'])),
    [],
  );

  const single = parseApiInput([
    'not-a-url',
    'ftp://api.example.com/file',
    'https://user:pass@api.example.com/private',
    'https://api.example.com/ok',
    'https://api.example.com/ok#again',
  ]);
  assert.deepEqual(formatSkipNotices(single), [
    'Skipped 3 invalid lines: 1 malformed URL; 1 unsupported scheme (only http:// and https:// are supported); 1 URL containing embedded credentials.',
    'Ignored 1 duplicate URL.',
  ]);
  assert.equal(JSON.stringify(formatSkipNotices(single)).includes('pass'), false);

  const plural = parseApiInput([
    'bad one',
    'bad two',
    'ftp://api.example.com/a',
    'ftp://api.example.com/b',
    'https://u:p@api.example.com/a',
    'https://u:p@api.example.com/b',
    'https://api.example.com/ok',
    'https://api.example.com/ok',
    'https://api.example.com/ok',
  ]);
  assert.deepEqual(formatSkipNotices(plural), [
    'Skipped 6 invalid lines: 2 malformed URLs; 2 unsupported schemes (only http:// and https:// are supported); 2 URLs containing embedded credentials.',
    'Ignored 2 duplicate URLs.',
  ]);
});

test('formatSummary aligns all five summary rows and renders a missing average as a dash', () => {
  const output = formatSummary(
    {
      total: 3,
      successful: 0,
      failed: 3,
      averageResponseTimeMs: null,
      totalDurationMs: 1540,
    },
    plain,
  );

  assert.equal(
    output,
    [
      'Summary',
      '  Total APIs tested       3',
      '  Successful APIs         0',
      '  Failed APIs             3',
      '  Average response time   -',
      '  Total testing duration  1.54s',
    ].join('\n'),
  );
});

test('formatSummary colors nonzero success and failure counts when color is enabled', () => {
  const output = formatSummary(
    {
      total: 4,
      successful: 2,
      failed: 2,
      averageResponseTimeMs: 120,
      totalDurationMs: 350,
    },
    colored,
  );

  assert.ok(output.includes('  Successful APIs         \u001b[32m2\u001b[39m'));
  assert.ok(output.includes('  Failed APIs             \u001b[31m2\u001b[39m'));
  assert.ok(output.includes('  Average response time   120ms'));
  assert.ok(output.includes('  Total testing duration  350ms'));

  const zeroFailures = formatSummary(
    {
      total: 1,
      successful: 1,
      failed: 0,
      averageResponseTimeMs: 0,
      totalDurationMs: 0,
    },
    colored,
  );
  assert.equal(zeroFailures.includes('\u001b[31m'), false);
});
