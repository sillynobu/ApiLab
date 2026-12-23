import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ClipboardError,
  clipboardHelpMessage,
  createClipboard,
  formatClipboardPayload,
} from '../src/clipboard.js';

test('formatClipboardPayload puts every URL on its own line', () => {
  assert.equal(
    formatClipboardPayload([
      'https://api.example.com/users',
      'https://api.example.com/posts',
      'https://api.example.com/products',
    ]),
    'https://api.example.com/users\nhttps://api.example.com/posts\nhttps://api.example.com/products',
  );

  assert.equal(
    formatClipboardPayload(['https://api.example.com/only']),
    'https://api.example.com/only',
  );
});

test('formatClipboardPayload rejects empty and unsafe clipboard data', () => {
  for (const invalid of [[], null, undefined, 'not-an-array', [''], [42]]) {
    assert.throws(() => formatClipboardPayload(invalid), ClipboardError);
  }

  assert.throws(
    () => formatClipboardPayload(['https://api.example.com/a\nhttps://api.example.com/b']),
    /invalid clipboard data/,
  );
  assert.throws(
    () => formatClipboardPayload(['https://api.example.com/a\r\ninjected']),
    /invalid clipboard data/,
  );
});

test('createClipboard copies newline-separated working URLs with an injected writer', async () => {
  const writes = [];
  const clipboard = createClipboard({
    write: async (text) => {
      writes.push(text);
    },
    platform: 'linux',
  });

  const urls = [
    'https://api.example.com/users',
    'https://api.example.com/posts',
  ];
  const result = await clipboard.copy(urls);

  assert.deepEqual(result, { count: 2 });
  assert.deepEqual(writes, [
    'https://api.example.com/users\nhttps://api.example.com/posts',
  ]);
  assert.deepEqual(urls, [
    'https://api.example.com/users',
    'https://api.example.com/posts',
  ]);
});

test('createClipboard converts writer failures into safe platform-specific errors', async () => {
  const underlyingError = new Error('internal failure with sensitive detail');
  const clipboard = createClipboard({
    write: async () => {
      throw underlyingError;
    },
    platform: 'win32',
  });

  await assert.rejects(
    () => clipboard.copy(['https://api.example.com/ok']),
    (error) => {
      assert.ok(error instanceof ClipboardError);
      assert.equal(error.name, 'ClipboardError');
      assert.equal(error.message, clipboardHelpMessage('win32'));
      assert.match(error.message, /Windows desktop session/);
      assert.equal(error.message.includes('sensitive detail'), false);
      assert.equal(error.cause, underlyingError);
      return true;
    },
  );
});

test('createClipboard handles payload errors before invoking the writer', async () => {
  let writerCalled = false;
  const clipboard = createClipboard({
    write: async () => {
      writerCalled = true;
    },
    platform: 'darwin',
  });

  await assert.rejects(() => clipboard.copy([]), /No working APIs to copy/);
  await assert.rejects(
    () => clipboard.copy(['https://api.example.com/ok\nmalicious']),
    /invalid clipboard data/,
  );
  assert.equal(writerCalled, false);
});

test('clipboardHelpMessage gives platform-specific guidance', () => {
  assert.match(clipboardHelpMessage('win32'), /Windows desktop session/);
  assert.match(clipboardHelpMessage('darwin'), /pbcopy/);
  assert.match(clipboardHelpMessage('linux'), /X11/);
  assert.match(clipboardHelpMessage('linux'), /Wayland/);
  assert.match(clipboardHelpMessage('freebsd'), /not .* platform|this platform/);
});

test('createClipboard requires a writer function', () => {
  assert.throws(() => createClipboard({ write: null }), TypeError);
});
