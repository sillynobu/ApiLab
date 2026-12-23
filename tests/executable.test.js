import assert from 'node:assert/strict';
import test from 'node:test';
import { VERSION } from '../src/constants.js';
import { runExecutable } from './helpers/run-cli.js';
import { withTestServer } from './helpers/test-server.js';

test('the executable handles --help, --version, and invalid options', async () => {
  const help = await runExecutable(['--help']);
  assert.equal(help.code, 0);
  assert.match(help.stdout, /^Usage: apilab \[options\]/);
  assert.equal(help.stderr, '');

  const version = await runExecutable(['--version']);
  assert.equal(version.code, 0);
  assert.equal(version.stdout, `${VERSION}\n`);
  assert.equal(version.stderr, '');

  const invalid = await runExecutable(['--does-not-exist']);
  assert.equal(invalid.code, 1);
  assert.equal(invalid.stdout, '');
  assert.match(invalid.stderr, /^Error: Unknown option\./);
  assert.equal(invalid.stderr.includes('at '), false);
});

test('the executable exits with code 1 when standard input is empty', async () => {
  const result = await runExecutable([], { input: '' });

  assert.equal(result.code, 1);
  assert.ok(result.stdout.includes('ApiLab'));
  assert.ok(
    result.stdout.includes(
      'No valid API URLs were provided. Nothing was tested.',
    ),
  );
  assert.equal(result.stdout.includes('Testing '), false);
  assert.equal(result.stderr, '');
});

test('unexpected internal errors print a generic message without details or URLs', async () => {
  await withTestServer(async (server) => {
    const secretUrl = `${server.baseUrl}/ok?token=do-not-print`;
    const preload =
      'data:text/javascript,' +
      encodeURIComponent(
        "process.stdout.write = () => { throw new Error('sensitive internal detail'); };",
      );

    const result = await runExecutable([], {
      input: `${secretUrl}\n\n2\n`,
      env: { NODE_OPTIONS: `--import=${preload}` },
    });

    assert.equal(result.code, 1);
    assert.equal(
      result.stderr,
      'ApiLab encountered an unexpected error and could not complete.\n',
    );
    assert.equal(result.stderr.includes('sensitive internal detail'), false);
    assert.equal(result.stderr.includes('do-not-print'), false);
    assert.equal(result.stderr.includes(secretUrl), false);
    assert.equal(result.stderr.includes('    at '), false);
  });
});

test('the executable completes a piped non-interactive run with CRLF line endings', async () => {
  await withTestServer(async (server) => {
    const ok = `${server.baseUrl}/ok`;
    const missing = `${server.baseUrl}/not-found`;
    const error = `${server.baseUrl}/server-error`;
    const slow = `${server.baseUrl}/slow`;

    const input =
      [ok, missing, error, slow, '', '2'].join('\r\n') + '\r\n';

    const result = await runExecutable(
      ['--timeout', '200', '--concurrency', '2'],
      { input, env: { NO_COLOR: '1' } },
    );

    assert.equal(result.code, 0);
    assert.equal(result.stderr, '');
    assert.equal(result.stdout.includes('\u001b['), false);
    assert.ok(result.stdout.startsWith('┌'));
    assert.ok(
      result.stdout.includes(
        'Testing 4 APIs (concurrency 2, timeout 200ms)...',
      ),
    );
    assert.ok(result.stdout.includes('│ 200 OK'));
    assert.ok(result.stdout.includes('│ 404 Not Found'));
    assert.ok(result.stdout.includes('│ 500 Internal Server Error'));
    assert.ok(result.stdout.includes('│ TIMEOUT'));
    assert.match(
      result.stdout,
      /Summary\n  Total APIs tested\s+4\n  Successful APIs\s+1\n  Failed APIs\s+3/,
    );
    assert.ok(
      result.stdout.includes(`WORKING APIS\n  1. ${ok}\n`),
    );
    assert.ok(result.stdout.includes('  1. [ Copy All Working APIs ]'));
    assert.equal(result.stdout.includes(missing + '\n  2.'), false);

    // Results stay in input order, but requests dispatched in the same
    // concurrency wave may reach the server in any order.
    assert.deepEqual(
      server.state.requests.map((request) => request.url).sort(),
      ['/not-found', '/ok', '/server-error', '/slow'],
    );
    const tableRows = result.stdout
      .split('\n')
      .filter((line) => line.startsWith('│ ') && line.includes('http://'))
      .map((line) => line.split('│').at(-2).trim());
    assert.deepEqual(tableRows, [ok, missing, error, slow]);
  });
});
