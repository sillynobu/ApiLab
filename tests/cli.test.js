import assert from 'node:assert/strict';
import test from 'node:test';
import { VERSION } from '../src/constants.js';
import { runCliInProcess } from './helpers/run-cli.js';
import { withTestServer } from './helpers/test-server.js';

const countOccurrences = (text, needle) => text.split(needle).length - 1;

test('--help prints usage only and --version prints the package version', async () => {
  const help = await runCliInProcess({ args: ['--help'] });
  assert.equal(help.exitCode, 0);
  assert.match(help.stdout, /^Usage: apilab \[options\]/);
  assert.ok(help.stdout.includes('--concurrency <n>'));
  assert.ok(help.stdout.includes('--timeout <ms>'));
  assert.equal(help.stdout.includes('Paste API URLs'), false);
  assert.equal(help.stderr, '');

  const version = await runCliInProcess({ args: ['--version'] });
  assert.equal(version.exitCode, 0);
  assert.equal(version.stdout, `${VERSION}\n`);
  assert.equal(version.stderr, '');
});

test('usage errors go to stderr, return exit code 1, and never echo user arguments', async () => {
  const secretUrl = 'https://api.example.com/private?token=top-secret';
  const positional = await runCliInProcess({ args: [secretUrl] });

  assert.equal(positional.exitCode, 1);
  assert.equal(positional.stdout, '');
  assert.match(positional.stderr, /^Error: /);
  assert.match(positional.stderr, /not as command-line arguments/);
  assert.equal(positional.stderr.includes('top-secret'), false);
  assert.equal(positional.stderr.includes(secretUrl), false);

  const badConcurrency = await runCliInProcess({
    args: ['--concurrency', '0'],
  });
  assert.equal(badConcurrency.exitCode, 1);
  assert.equal(badConcurrency.stdout, '');
  assert.match(badConcurrency.stderr, /--concurrency/);
  assert.match(badConcurrency.stderr, /1 to 20/);
  assert.equal(badConcurrency.stderr.includes('at '), false);
});

test('empty, whitespace-only, and immediate EOF input do not start testing', async () => {
  for (const input of ['\n', '   \n', '']) {
    const result = await runCliInProcess({ input });

    assert.equal(result.exitCode, 1, `input ${JSON.stringify(input)}`);
    assert.ok(result.stdout.includes('ApiLab'));
    assert.ok(result.stdout.includes('Paste API URLs, one per line.'));
    assert.ok(
      result.stdout.includes(
        '✖ No valid API URLs were provided. Nothing was tested.',
      ),
    );
    assert.equal(result.stdout.includes('Testing '), false);
    assert.equal(result.stdout.includes('Summary'), false);
    assert.equal(result.stdout.includes('WORKING APIS'), false);
    assert.equal(result.stderr, '');
    assert.equal(result.clipboardInvocations, 0);
  }
});

test('invalid-only input is rejected without echoing entered URLs or sending requests', async () => {
  let fetchCalls = 0;
  const input = [
    'not a url',
    'ftp://api.example.com/file',
    'https://user:secret@api.example.com/private?token=abc123',
    '',
  ].join('\n');

  const result = await runCliInProcess({
    input,
    fetchImpl: async () => {
      fetchCalls += 1;
      throw new Error('fetch must not be called');
    },
  });

  assert.equal(result.exitCode, 1);
  assert.equal(fetchCalls, 0);
  assert.ok(
    result.stdout.includes(
      '! Skipped 3 invalid lines: 1 malformed URL; 1 unsupported scheme (only http:// and https:// are supported); 1 URL containing embedded credentials.',
    ),
  );
  assert.ok(
    result.stdout.includes(
      '✖ No valid API URLs were provided. Nothing was tested.',
    ),
  );
  assert.equal(result.stdout.includes('Testing '), false);
  assert.equal(result.stdout.includes('Summary'), false);
  for (const entered of [
    'not a url',
    'ftp://api.example.com',
    'secret',
    'abc123',
    'api.example.com/private',
  ]) {
    assert.equal(
      result.stdout.includes(entered),
      false,
      `output must not echo ${entered}`,
    );
  }
  assert.equal(result.stderr, '');
});

test('a full mixed run reports notices, table, colors-free statuses, summary, and working APIs', async () => {
  await withTestServer(async (server) => {
    const ok = `${server.baseUrl}/ok`;
    const redirect = `${server.baseUrl}/redirect`;
    const notFound = `${server.baseUrl}/not-found`;
    const serverError = `${server.baseUrl}/server-error`;
    const slow = `${server.baseUrl}/slow`;

    const input =
      [
        `  ${ok}  `,
        `${ok}#duplicate-fragment`,
        redirect,
        notFound,
        serverError,
        slow,
        'ftp://api.example.com/file',
        'not-a-url',
        'https://user:pass@api.example.com/private',
        '',
        '2',
      ].join('\n') + '\n';

    const result = await runCliInProcess({
      input,
      args: ['--timeout', '200', '--concurrency', '3'],
    });

    assert.equal(result.exitCode, 0);
    assert.equal(result.stderr, '');
    assert.equal(result.stdout.includes('\u001b['), false);

    assert.ok(
      result.stdout.includes(
        'Testing 5 APIs (concurrency 3, timeout 200ms)...',
      ),
    );
    assert.ok(
      result.stdout.includes(
        '! Skipped 3 invalid lines: 1 malformed URL; 1 unsupported scheme (only http:// and https:// are supported); 1 URL containing embedded credentials.\n',
      ),
    );
    assert.ok(result.stdout.includes('! Ignored 1 duplicate URL.\n'));
    assert.equal(result.stdout.includes('ftp://api.example.com'), false);
    assert.equal(result.stdout.includes('pass@'), false);
    assert.equal(result.stdout.includes('api.example.com/private'), false);

    for (const expected of [
      '│ STATUS',
      'RESPONSE TIME',
      'API URL',
      '│ 200 OK',
      '│ 404 Not Found',
      '│ 500 Internal Server Error',
      '│ TIMEOUT',
    ]) {
      assert.ok(
        result.stdout.includes(expected),
        `output should include ${expected}`,
      );
    }

    const timeoutRow = result.stdout
      .split('\n')
      .find((line) => line.includes('TIMEOUT'));
    assert.match(
      timeoutRow,
      /│ TIMEOUT\s+│\s+- │ http:\/\/127\.0\.0\.1:\d+\/slow\s+│/,
    );

    assert.equal(countOccurrences(result.stdout, ok), 2);
    assert.equal(countOccurrences(result.stdout, redirect), 2);
    assert.equal(countOccurrences(result.stdout, notFound), 1);
    assert.equal(countOccurrences(result.stdout, serverError), 1);
    assert.equal(countOccurrences(result.stdout, slow), 1);

    assert.match(
      result.stdout,
      /Summary\n  Total APIs tested\s+5\n  Successful APIs\s+2\n  Failed APIs\s+3\n  Average response time\s+(\d+ms|\d+\.\d{2}s)\n  Total testing duration\s+(\d+ms|\d+\.\d{2}s)/,
    );
    assert.ok(
      result.stdout.includes(
        `WORKING APIS\n  1. ${ok}\n  2. ${redirect}\n`,
      ),
    );
    assert.ok(
      result.stdout.includes(
        'What would you like to do?\n  1. [ Copy All Working APIs ]\n  2. Exit\n',
      ),
    );

    assert.equal(result.clipboardInvocations, 0);
    assert.equal(result.clipboardWrites.length, 0);

    // /ok, /redirect -> /ok, /not-found, /server-error, /slow (aborted)
    assert.equal(server.state.requests.length, 6);
  });
});

test('a run with no 2xx responses omits the copy menu and exits successfully', async () => {
  await withTestServer(async (server) => {
    const input = [
      `${server.baseUrl}/not-found`,
      `${server.baseUrl}/server-error`,
      '',
    ].join('\n');

    const result = await runCliInProcess({ input });

    assert.equal(result.exitCode, 0);
    assert.ok(
      result.stdout.includes(
        'No working APIs found (no 2xx responses).',
      ),
    );
    assert.match(
      result.stdout,
      /Total APIs tested\s+2\n  Successful APIs\s+0\n  Failed APIs\s+2/,
    );
    assert.equal(result.stdout.includes('What would you like to do?'), false);
    assert.equal(result.stdout.includes('[ Copy All Working APIs ]'), false);
    assert.equal(result.clipboardInvocations, 0);
  });
});

test('connection failures appear as ERROR and are excluded from average response time', async () => {
  let fetchCalls = 0;
  const fetchImpl = async (url, options) => {
    fetchCalls += 1;

    if (url.endsWith('/down')) {
      throw new TypeError('simulated connection failure');
    }

    return fetch(url, options);
  };

  await withTestServer(async (server) => {
    const input = [
      `${server.baseUrl}/ok`,
      'https://api.example.com/down',
      '',
    ].join('\n');

    const result = await runCliInProcess({ input, fetchImpl });

    assert.equal(result.exitCode, 0);
    assert.equal(fetchCalls, 2);
    assert.match(result.stdout, /│ ERROR\s+│\s+- │ https:\/\/api\.example\.com\/down/);
    assert.match(
      result.stdout,
      /Total APIs tested\s+2\n  Successful APIs\s+1\n  Failed APIs\s+1\n  Average response time\s+\d+ms/,
    );
    assert.ok(
      result.stdout.includes(
        `WORKING APIS\n  1. ${server.baseUrl}/ok\n`,
      ),
    );
    assert.equal(
      result.stdout.includes('https://api.example.com/down\n  2.'),
      false,
    );
  });
});

test('choosing the copy option writes only 2xx URLs, one per line, and confirms success', async () => {
  await withTestServer(async (server) => {
    const ok = `${server.baseUrl}/ok`;
    const redirect = `${server.baseUrl}/redirect`;
    const input = [
      ok,
      redirect,
      `${server.baseUrl}/not-found`,
      `${server.baseUrl}/server-error`,
      '',
      '',
    ].join('\n') + '\n';

    const result = await runCliInProcess({ input });

    assert.equal(result.exitCode, 0);
    assert.equal(result.clipboardInvocations, 1);
    assert.deepEqual(result.clipboardWrites, [`${ok}\n${redirect}`]);
    assert.ok(
      result.stdout.includes('✔ Copied 2 working APIs to the clipboard.\n'),
    );
    assert.equal(
      result.stdout.includes(`${server.baseUrl}/not-found\n${server.baseUrl}/server-error`),
      false,
    );
  });
});

test('copying one working API uses singular confirmation text and selecting 1 explicitly works', async () => {
  await withTestServer(async (server) => {
    const ok = `${server.baseUrl}/ok`;
    const input = [ok, '', '1'].join('\n') + '\n';

    const result = await runCliInProcess({ input });

    assert.equal(result.exitCode, 0);
    assert.deepEqual(result.clipboardWrites, [ok]);
    assert.ok(
      result.stdout.includes('✔ Copied 1 working API to the clipboard.\n'),
    );
  });
});

test('invalid menu selections are re-prompted before a valid choice', async () => {
  await withTestServer(async (server) => {
    const input = [
      `${server.baseUrl}/ok`,
      '',
      'maybe',
      '9',
      '1',
    ].join('\n') + '\n';

    const result = await runCliInProcess({ input });

    assert.equal(result.exitCode, 0);
    assert.equal(
      countOccurrences(result.stdout, 'Please enter 1 or 2.'),
      2,
    );
    assert.equal(result.clipboardInvocations, 1);
    assert.deepEqual(result.clipboardWrites, [`${server.baseUrl}/ok`]);
  });
});

test('clipboard failures are reported gracefully with exit code 1', async () => {
  await withTestServer(async (server) => {
    const input = [`${server.baseUrl}/ok`, '', ''].join('\n') + '\n';

    const result = await runCliInProcess({
      input,
      platform: 'linux',
      clipboardWriter: async () => {
        throw new Error('sensitive internal clipboard failure');
      },
    });

    assert.equal(result.exitCode, 1);
    assert.equal(result.clipboardInvocations, 1);
    assert.ok(
      result.stdout.includes(
        '✖ Could not copy to the clipboard. A graphical display session is required (X11, or Wayland with wl-clipboard installed).\n',
      ),
    );
    assert.equal(
      result.stdout.includes('sensitive internal clipboard failure'),
      false,
    );
    assert.equal(result.stdout.includes('    at '), false);
  });
});

test('end-of-file at the menu exits without copying; end-of-file after URLs still submits them', async () => {
  await withTestServer(async (server) => {
    const ok = `${server.baseUrl}/ok`;

    const menuEof = await runCliInProcess({ input: `${ok}\n\n` });
    assert.equal(menuEof.exitCode, 0);
    assert.equal(menuEof.clipboardInvocations, 0);
    assert.ok(menuEof.stdout.includes('What would you like to do?'));

    const urlsEof = await runCliInProcess({ input: ok });
    assert.equal(urlsEof.exitCode, 0);
    assert.ok(urlsEof.stdout.includes(`│ 200 OK`));
    assert.match(urlsEof.stdout, /Total APIs tested\s+1/);
    assert.equal(urlsEof.clipboardInvocations, 0);
  });
});

test('only explicitly supplied URLs are requested', async () => {
  await withTestServer(async (server) => {
    const result = await runCliInProcess({
      input: `${server.baseUrl}/ok\n\n2\n`,
    });

    assert.equal(result.exitCode, 0);
    assert.deepEqual(
      server.state.requests.map((request) => request.url),
      ['/ok'],
    );
  });
});
