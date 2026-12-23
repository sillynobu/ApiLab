import {
  DEFAULT_CONCURRENCY,
  DEFAULT_TIMEOUT_MS,
  MAX_CONCURRENCY,
  MAX_TIMEOUT_MS,
  MIN_CONCURRENCY,
  MIN_TIMEOUT_MS,
  USER_AGENT,
} from './constants.js';
import { sanitizeStatusText } from './sanitize.js';

const defaultNow = () => performance.now();

function assertIntegerInRange(value, name, min, max) {
  if (!Number.isInteger(value) || value < min || value > max) {
    throw new RangeError(
      `${name} must be an integer between ${min} and ${max}.`,
    );
  }
}

function assertFunction(value, name) {
  if (typeof value !== 'function') {
    throw new TypeError(`${name} must be a function.`);
  }
}

function validateOptions({ concurrency, timeoutMs, fetchImpl, now }) {
  assertIntegerInRange(
    concurrency,
    'concurrency',
    MIN_CONCURRENCY,
    MAX_CONCURRENCY,
  );
  assertIntegerInRange(
    timeoutMs,
    'timeoutMs',
    MIN_TIMEOUT_MS,
    MAX_TIMEOUT_MS,
  );
  assertFunction(fetchImpl, 'fetchImpl');
  assertFunction(now, 'now');
}

/**
 * Test one URL with a GET request using the native Fetch API.
 * Resolves (never rejects) for HTTP, timeout, and network failures.
 * No request body is downloaded; only status and headers are observed.
 */
export async function testApi(
  url,
  {
    timeoutMs = DEFAULT_TIMEOUT_MS,
    fetchImpl = globalThis.fetch,
    now = defaultNow,
  } = {},
) {
  if (typeof url !== 'string' || url === '') {
    throw new TypeError('url must be a non-empty string.');
  }
  validateOptions({
    concurrency: MIN_CONCURRENCY,
    timeoutMs,
    fetchImpl,
    now,
  });

  const controller = new AbortController();
  let timedOut = false;

  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  const startedAt = now();

  try {
    const response = await fetchImpl(url, {
      method: 'GET',
      redirect: 'follow',
      signal: controller.signal,
      headers: {
        accept: '*/*',
        'user-agent': USER_AGENT,
      },
    });

    const durationMs = Math.max(0, Math.round(now() - startedAt));
    clearTimeout(timer);

    // Only the status is needed. Release the response body so connections are
    // not kept open and large payloads are never downloaded.
    try {
      await response.body?.cancel();
    } catch {
      // A body that cannot be cancelled has no effect on the measured status.
    }

    return {
      url,
      outcome: 'http',
      status: response.status,
      statusText: sanitizeStatusText(response.statusText),
      durationMs,
    };
  } catch {
    if (timedOut || controller.signal.aborted) {
      return {
        url,
        outcome: 'timeout',
        status: null,
        statusText: '',
        durationMs: null,
      };
    }

    return {
      url,
      outcome: 'network',
      status: null,
      statusText: '',
      durationMs: null,
    };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Test all URLs with a bounded worker pool.
 * Results are returned in input order and one failure never stops the others.
 */
export async function testApis(
  urls,
  {
    concurrency = DEFAULT_CONCURRENCY,
    timeoutMs = DEFAULT_TIMEOUT_MS,
    fetchImpl = globalThis.fetch,
    now = defaultNow,
  } = {},
) {
  if (!Array.isArray(urls)) {
    throw new TypeError('urls must be an array.');
  }
  validateOptions({ concurrency, timeoutMs, fetchImpl, now });

  const startedAt = now();
  const results = new Array(urls.length);
  let nextIndex = 0;

  async function worker() {
    while (nextIndex < urls.length) {
      const index = nextIndex;
      nextIndex += 1;

      results[index] = await testApi(urls[index], {
        timeoutMs,
        fetchImpl,
        now,
      });
    }
  }

  const workerCount = Math.min(concurrency, urls.length);
  await Promise.all(
    Array.from({ length: workerCount }, () => worker()),
  );

  return {
    results,
    durationMs: Math.max(0, Math.round(now() - startedAt)),
  };
}
