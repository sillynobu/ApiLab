import assert from 'node:assert/strict';
import test from 'node:test';
import { createPalette, shouldUseColor } from '../src/colors.js';

test('shouldUseColor disables color for non-TTY streams by default', () => {
  assert.equal(shouldUseColor({ isTTY: false }, {}), false);
  assert.equal(shouldUseColor({}, {}), false);
  assert.equal(shouldUseColor(undefined, {}), false);
});

test('shouldUseColor enables color for TTY streams unless TERM is dumb', () => {
  assert.equal(shouldUseColor({ isTTY: true }, {}), true);
  assert.equal(shouldUseColor({ isTTY: true }, { TERM: 'xterm-256color' }), true);
  assert.equal(shouldUseColor({ isTTY: true }, { TERM: 'dumb' }), false);
});

test('shouldUseColor honors NO_COLOR and FORCE_COLOR', () => {
  assert.equal(shouldUseColor({ isTTY: true }, { NO_COLOR: '1' }), false);
  assert.equal(shouldUseColor({ isTTY: true }, { NO_COLOR: '' }), false);
  assert.equal(shouldUseColor({ isTTY: false }, { NO_COLOR: '1', FORCE_COLOR: '1' }), false);
  assert.equal(shouldUseColor({ isTTY: false }, { FORCE_COLOR: '1' }), true);
  assert.equal(shouldUseColor({ isTTY: true }, { FORCE_COLOR: '0' }), false);
});

test('createPalette returns identity functions when disabled and ANSI wrappers when enabled', () => {
  const disabled = createPalette(false);
  assert.equal(disabled.enabled, false);
  assert.equal(disabled.green('200 OK'), '200 OK');
  assert.equal(disabled.bold('STATUS'), 'STATUS');

  const enabled = createPalette(true);
  assert.equal(enabled.enabled, true);
  assert.equal(enabled.green('200 OK'), '\u001b[32m200 OK\u001b[39m');
  assert.equal(enabled.yellow('404'), '\u001b[33m404\u001b[39m');
  assert.equal(enabled.red('ERROR'), '\u001b[31mERROR\u001b[39m');
  assert.equal(enabled.bold('STATUS'), '\u001b[1mSTATUS\u001b[22m');
});
