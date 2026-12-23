import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DEFAULT_CONCURRENCY,
  DEFAULT_TIMEOUT_MS,
} from '../src/constants.js';
import {
  formatHelp,
  parseCliOptions,
  UsageError,
} from '../src/options.js';

test('uses documented defaults when no options are supplied', () => {
  assert.deepEqual(parseCliOptions([]), {
    help: false,
    version: false,
    concurrency: DEFAULT_CONCURRENCY,
    timeoutMs: DEFAULT_TIMEOUT_MS,
  });
});

test('parses help and version flags, including short aliases', () => {
  assert.equal(parseCliOptions(['--help']).help, true);
  assert.equal(parseCliOptions(['-h']).help, true);
  assert.equal(parseCliOptions(['--version']).version, true);
  assert.equal(parseCliOptions(['-v']).version, true);
  assert.equal(
    parseCliOptions(['--help', '--concurrency', '0']).help,
    true,
    'help should win before numeric validation',
  );
});

test('parses custom concurrency and timeout in both argument forms', () => {
  assert.deepEqual(parseCliOptions(['--concurrency', '3', '--timeout', '5000']), {
    help: false,
    version: false,
    concurrency: 3,
    timeoutMs: 5000,
  });

  assert.deepEqual(parseCliOptions(['--concurrency=20', '--timeout=100']), {
    help: false,
    version: false,
    concurrency: 20,
    timeoutMs: 100,
  });

  assert.equal(parseCliOptions(['--concurrency', '1']).concurrency, 1);
  assert.equal(
    parseCliOptions(['--timeout', '60000']).timeoutMs,
    60000,
  );
});

test('rejects out-of-range and non-integer numeric options', () => {
  const invalidConcurrency = ['0', '21', '1.5', 'abc', '1e2', ''];
  for (const value of invalidConcurrency) {
    assert.throws(
      () => parseCliOptions(['--concurrency', value]),
      (error) => {
        assert.ok(error instanceof UsageError);
        assert.match(error.message, /--concurrency/);
        assert.match(error.message, /1 to 20/);
        return true;
      },
      `expected rejection for concurrency ${JSON.stringify(value)}`,
    );
  }

  const invalidTimeout = ['99', '60001', '250.5', '5s', 'abc'];
  for (const value of invalidTimeout) {
    assert.throws(
      () => parseCliOptions(['--timeout', value]),
      (error) => {
        assert.ok(error instanceof UsageError);
        assert.match(error.message, /--timeout/);
        assert.match(error.message, /100 to 60000/);
        return true;
      },
      `expected rejection for timeout ${JSON.stringify(value)}`,
    );
  }
});

test('rejects unknown, incomplete, and positional arguments without echoing them', () => {
  assert.throws(
    () => parseCliOptions(['--json']),
    (error) => {
      assert.ok(error instanceof UsageError);
      assert.match(error.message, /Unknown option/);
      assert.equal(error.message.includes('--json'), false);
      return true;
    },
  );

  assert.throws(
    () => parseCliOptions(['--concurrency', '5', '--timeout']),
    (error) => {
      assert.ok(error instanceof UsageError);
      assert.match(error.message, /missing its value/);
      return true;
    },
  );

  const secretUrl = 'https://api.example.com/private?token=do-not-echo';
  assert.throws(
    () => parseCliOptions([secretUrl]),
    (error) => {
      assert.ok(error instanceof UsageError);
      assert.match(error.message, /not as command-line arguments/);
      assert.equal(error.message.includes('do-not-echo'), false);
      assert.equal(error.message.includes(secretUrl), false);
      return true;
    },
  );
});

test('help text documents every implemented option and no fictional flags', () => {
  const help = formatHelp();

  for (const expected of [
    'Usage: apilab [options]',
    '--help',
    '--version',
    '--concurrency <n>',
    '--timeout <ms>',
    '1-20',
    '100-60000',
    'default: 5',
    'default: 10000',
    'apilab --concurrency 3 --timeout 5000',
  ]) {
    assert.ok(help.includes(expected), `help should include ${expected}`);
  }
});
