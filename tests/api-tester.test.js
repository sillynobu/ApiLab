import assert from 'node:assert/strict';
import test from 'node:test';
import { testApi, testApis } from '../src/api-tester.js';
import { USER_AGENT, VERSION } from '../src/constants.js';
import {
  getUnusedPort,
  withTestServer,
} from './helpers/test-server.js';

test('testApi sends one GET request and captures status, reason phrase, and duration', async () => {
  await withTestServer(async (server) => {
    const result = await testApi(`${server.baseUrl}/ok`);

    assert.equal(result.url, `${server.baseUrl}/ok`);
    assert.equal(result.outcome, 'http');
    assert.equal(result.status, 200);
    assert.equal(result.statusText, 'OK');
    assert.equal(Number.isInteger(result.durationMs), true);
    assert.ok(result.durationMs >= 0);

    assert.equal(server.state.requests.length, 1);
    const request = server.state.requests[0];
    assert.equal(request.method, 'GET');
    assert.equal(request.url, '/ok');
    assert.equal(request.headers['user-agent'], USER_AGENT);
    assert.equal(request.headers['user-agent'], `ApiLab/${VERSION}`);
    assert.equal(request.headers.authorization, undefined);
    assert.equal(request.headers.cookie, undefined);
  });
});

test('testApi captures 2xx, 4xx, and 5xx statuses without downloading the full body', async () => {
  await withTestServer(async (server) => {
    const created = await testApi(`${server.baseUrl}/created`);
    assert.equal(created.status, 201);
    assert.equal(created.statusText, 'Created');

    const noContent = await testApi(`${server.baseUrl}/no-content`);
    assert.equal(noContent.status, 204);
    assert.equal(noContent.statusText, 'No Content');
    assert.equal(typeof noContent.durationMs, 'number');

    const notFound = await testApi(`${server.baseUrl}/not-found`);
    assert.equal(notFound.status, 404);
    assert.equal(notFound.statusText, 'Not Found');

    const teapot = await testApi(`${server.baseUrl}/teapot`);
    assert.equal(teapot.status, 418);
    assert.equal(teapot.statusText, "I'm a Teapot");

    const serverError = await testApi(`${server.baseUrl}/server-error`);
    assert.equal(serverError.status, 500);
    assert.equal(serverError.statusText, 'Internal Server Error');

    const startedAt = performance.now();
    const stream = await testApi(`${server.baseUrl}/stream`, {
      timeoutMs: 500,
    });
    const elapsed = performance.now() - startedAt;
    assert.equal(stream.outcome, 'http');
    assert.equal(stream.status, 200);
    assert.ok(elapsed < 500, `endless body should not delay the result (${elapsed}ms)`);
  });
});

test('testApi follows redirects and reports the final response', async () => {
  await withTestServer(async (server) => {
    const redirected = await testApi(`${server.baseUrl}/redirect-chain`);
    assert.equal(redirected.outcome, 'http');
    assert.equal(redirected.status, 200);
    assert.equal(redirected.statusText, 'OK');

    const redirectedMissing = await testApi(
      `${server.baseUrl}/redirect-to-missing`,
    );
    assert.equal(redirectedMissing.outcome, 'http');
    assert.equal(redirectedMissing.status, 404);
    assert.equal(redirectedMissing.statusText, 'Not Found');

    assert.deepEqual(
      server.state.requests.map((request) => request.url),
      [
        '/redirect-chain',
        '/redirect',
        '/ok',
        '/redirect-to-missing',
        '/not-found',
      ],
    );
  });
});

test('testApi reports a redirect loop as a network failure without rejecting', async () => {
  await withTestServer(async (server) => {
    const result = await testApi(`${server.baseUrl}/redirect-loop`, {
      timeoutMs: 5000,
    });

    assert.deepEqual(result, {
      url: `${server.baseUrl}/redirect-loop`,
      outcome: 'network',
      status: null,
      statusText: '',
      durationMs: null,
    });
  });
});

test('testApi detects timeouts', async () => {
  await withTestServer(async (server) => {
    const startedAt = performance.now();
    const result = await testApi(`${server.baseUrl}/slow`, {
      timeoutMs: 100,
    });
    const elapsed = performance.now() - startedAt;

    assert.deepEqual(result, {
      url: `${server.baseUrl}/slow`,
      outcome: 'timeout',
      status: null,
      statusText: '',
      durationMs: null,
    });
    assert.ok(elapsed < 800, `timeout should happen promptly (${elapsed}ms)`);
  });
});

test('testApi reports connection failures and rejected fetches as network errors', async () => {
  const port = await getUnusedPort();
  const refused = await testApi(`http://127.0.0.1:${port}/`, {
    timeoutMs: 5000,
  });

  assert.deepEqual(refused, {
    url: `http://127.0.0.1:${port}/`,
    outcome: 'network',
    status: null,
    statusText: '',
    durationMs: null,
  });

  const rejected = await testApi('https://api.example.com/fail', {
    fetchImpl: async () => {
      throw new TypeError('simulated network failure');
    },
  });
  assert.equal(rejected.outcome, 'network');
});

test('testApi measures elapsed time with the injected clock and sanitizes status text', async () => {
  const times = [100, 142.6];
  const result = await testApi('https://api.example.com/ok', {
    fetchImpl: async () => ({
      status: 200,
      statusText: 'OK\u001b[31m',
      body: null,
    }),
    now: () => times.shift(),
  });

  assert.equal(result.durationMs, 43);
  assert.equal(result.statusText, 'OK [31m');
});

test('testApi never settles a fetch that hangs forever', async () => {
  const result = await testApi('https://api.example.com/hang', {
    timeoutMs: 100,
    fetchImpl: (_url, options) =>
      new Promise((_resolve, reject) => {
        options.signal.addEventListener('abort', () => {
          reject(new DOMException('aborted', 'AbortError'));
        });
      }),
  });

  assert.equal(result.outcome, 'timeout');
});

test('testApis returns an empty result set for empty input', async () => {
  await withTestServer(async (server) => {
    const run = await testApis([]);

    assert.deepEqual(run.results, []);
    assert.equal(run.durationMs, 0);
    assert.equal(server.state.requests.length, 0);
  });
});

test('testApis enforces the concurrency limit and preserves input order', async () => {
  await withTestServer(async (server) => {
    const urls = Array.from(
      { length: 6 },
      (_value, index) => `${server.baseUrl}/hold?item=${index + 1}`,
    );

    const run = await testApis(urls, {
      concurrency: 2,
      timeoutMs: 5000,
    });

    assert.equal(run.results.length, 6);
    assert.deepEqual(
      run.results.map((result) => result.url),
      urls,
    );
    assert.deepEqual(
      run.results.map((result) => result.status),
      [200, 200, 200, 200, 200, 200],
    );
    assert.equal(server.state.maxActiveHold, 2);
    assert.ok(run.durationMs >= 200, 'three waves of 100ms requests should take at least 200ms');
  });
});

test('testApis isolates failures, timeouts, and successes from each other', async () => {
  await withTestServer(async (server) => {
    const urls = [
      `${server.baseUrl}/ok`,
      `${server.baseUrl}/server-error`,
      `${server.baseUrl}/slow`,
      `${server.baseUrl}/redirect`,
      `${server.baseUrl}/not-found`,
      'https://api.example.com/injected-failure',
    ];

    const fetchImpl = (url, options) => {
      if (url.endsWith('/injected-failure')) {
        return Promise.reject(new TypeError('simulated network failure'));
      }
      return fetch(url, options);
    };

    const run = await testApis(urls, {
      concurrency: 3,
      timeoutMs: 100,
      fetchImpl,
    });

    assert.deepEqual(
      run.results.map((result) => ({
        url: result.url,
        outcome: result.outcome,
        status: result.status,
        label:
          result.outcome === 'http'
            ? `${result.status} ${result.statusText}`
            : result.outcome.toUpperCase(),
      })),
      [
        { url: urls[0], outcome: 'http', status: 200, label: '200 OK' },
        {
          url: urls[1],
          outcome: 'http',
          status: 500,
          label: '500 Internal Server Error',
        },
        { url: urls[2], outcome: 'timeout', status: null, label: 'TIMEOUT' },
        { url: urls[3], outcome: 'http', status: 200, label: '200 OK' },
        {
          url: urls[4],
          outcome: 'http',
          status: 404,
          label: '404 Not Found',
        },
        {
          url: urls[5],
          outcome: 'network',
          status: null,
          label: 'NETWORK',
        },
      ],
    );
  });
});

test('testApis validates its options and inputs', async () => {
  await assert.rejects(() => testApis('not-an-array'), TypeError);
  await assert.rejects(() => testApis([], { concurrency: 0 }), RangeError);
  await assert.rejects(() => testApis([], { concurrency: 21 }), RangeError);
  await assert.rejects(() => testApis([], { concurrency: 1.5 }), RangeError);
  await assert.rejects(() => testApis([], { timeoutMs: 99 }), RangeError);
  await assert.rejects(() => testApis([], { timeoutMs: 60001 }), RangeError);
  await assert.rejects(() => testApis([], { fetchImpl: null }), TypeError);
  await assert.rejects(() => testApi(''), TypeError);
});
