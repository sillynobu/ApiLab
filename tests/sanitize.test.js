import assert from 'node:assert/strict';
import test from 'node:test';
import {
  sanitizeForTerminal,
  sanitizeStatusText,
} from '../src/sanitize.js';

test('sanitizeForTerminal removes terminal escape sequences, control characters, and bidi overrides', () => {
  const dirty = '  hello\u001b[31m red\u001b[0m\nworld\u0000\u202E\u2066  ';
  const clean = sanitizeForTerminal(dirty);

  assert.equal(clean, 'hello [31m red [0m world');
  assert.equal(clean.includes('\u001b'), false);
  assert.equal(clean.includes('\u0000'), false);
  assert.equal(clean.includes('\u202E'), false);
  assert.equal(clean.includes('\n'), false);
});

test('sanitizeForTerminal handles nullish and non-string values', () => {
  assert.equal(sanitizeForTerminal(null), '');
  assert.equal(sanitizeForTerminal(undefined), '');
  assert.equal(sanitizeForTerminal(200), '200');
});

test('sanitizeStatusText limits remote reason phrases to 80 characters', () => {
  assert.equal(sanitizeStatusText('Not Found'), 'Not Found');
  assert.equal(sanitizeStatusText('x'.repeat(200)).length, 80);
  assert.equal(sanitizeStatusText('OK\u001b[2J'), 'OK [2J');
});
