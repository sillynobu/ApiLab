import { sanitizeStatusText } from './sanitize.js';

export function isSuccess(result) {
  return (
    result?.outcome === 'http' &&
    Number.isInteger(result.status) &&
    result.status >= 200 &&
    result.status <= 299
  );
}

/**
 * Map a result to its display severity:
 *   2xx                 -> success (green)
 *   3xx and 4xx         -> warning (yellow)
 *   5xx, timeouts, etc. -> error (red)
 */
export function getStatusTone(result) {
  if (result?.outcome !== 'http') {
    return 'error';
  }

  if (isSuccess(result)) {
    return 'success';
  }

  if (
    Number.isInteger(result.status) &&
    result.status >= 300 &&
    result.status <= 499
  ) {
    return 'warning';
  }

  return 'error';
}

export function formatStatusLabel(result) {
  if (result?.outcome === 'timeout') {
    return 'TIMEOUT';
  }

  if (result?.outcome === 'network') {
    return 'ERROR';
  }

  if (result?.outcome === 'http' && Number.isInteger(result.status)) {
    const reason = sanitizeStatusText(result.statusText ?? '');
    return reason ? `${result.status} ${reason}` : String(result.status);
  }

  return 'ERROR';
}

export function getWorkingApis(results) {
  return results.filter(isSuccess).map((result) => result.url);
}

export function summarizeResults(results, totalDurationMs = 0) {
  if (!Array.isArray(results)) {
    throw new TypeError('results must be an array.');
  }

  const httpDurations = [];
  let successful = 0;

  for (const result of results) {
    if (isSuccess(result)) {
      successful += 1;
    }

    if (
      result?.outcome === 'http' &&
      Number.isFinite(result.durationMs) &&
      result.durationMs >= 0
    ) {
      httpDurations.push(result.durationMs);
    }
  }

  const averageResponseTimeMs =
    httpDurations.length > 0
      ? Math.round(
          httpDurations.reduce((sum, duration) => sum + duration, 0) /
            httpDurations.length,
        )
      : null;

  return {
    total: results.length,
    successful,
    failed: results.length - successful,
    averageResponseTimeMs,
    totalDurationMs: Number.isFinite(totalDurationMs)
      ? Math.max(0, Math.round(totalDurationMs))
      : 0,
  };
}
