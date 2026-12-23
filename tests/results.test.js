import assert from 'node:assert/strict';
import test from 'node:test';
import {
  formatStatusLabel,
  getStatusTone,
  getWorkingApis,
  isSuccess,
  summarizeResults,
} from '../src/results.js';

const http = (status, statusText, durationMs, url = 'https://api.example.com') => ({
  url,
  outcome: 'http',
  status,
  statusText,
  durationMs,
});

const timeout = (url = 'https://api.example.com/slow') => ({
  url,
  outcome: 'timeout',
  status: null,
  statusText: '',
  durationMs: null,
});

const network = (url = 'https://api.example.com/down') => ({
  url,
  outcome: 'network',
  status: null,
  statusText: '',
  durationMs: null,
});

test('isSuccess is true only for 2xx HTTP responses', () => {
  for (const status of [200, 201, 204, 299]) {
    assert.equal(isSuccess(http(status, 'OK', 10)), true);
  }

  for (const status of [100, 199, 300, 301, 304, 400, 404, 500, 599]) {
    assert.equal(isSuccess(http(status, '', 10)), false);
  }

  assert.equal(isSuccess(timeout()), false);
  assert.equal(isSuccess(network()), false);
  assert.equal(isSuccess(null), false);
});

test('getStatusTone maps 2xx to success, 3xx/4xx to warning, and failures to error', () => {
  assert.equal(getStatusTone(http(200, 'OK', 10)), 'success');
  assert.equal(getStatusTone(http(299, 'OK', 10)), 'success');
  assert.equal(getStatusTone(http(300, 'Multiple Choices', 10)), 'warning');
  assert.equal(getStatusTone(http(301, 'Moved Permanently', 10)), 'warning');
  assert.equal(getStatusTone(http(304, 'Not Modified', 10)), 'warning');
  assert.equal(getStatusTone(http(400, 'Bad Request', 10)), 'warning');
  assert.equal(getStatusTone(http(499, 'Client Closed', 10)), 'warning');
  assert.equal(getStatusTone(http(500, 'Server Error', 10)), 'error');
  assert.equal(getStatusTone(http(599, 'Server Error', 10)), 'error');
  assert.equal(getStatusTone(timeout()), 'error');
  assert.equal(getStatusTone(network()), 'error');
});

test('formatStatusLabel produces the documented labels', () => {
  assert.equal(formatStatusLabel(http(200, 'OK', 10)), '200 OK');
  assert.equal(formatStatusLabel(http(404, 'Not Found', 10)), '404 Not Found');
  assert.equal(formatStatusLabel(http(204, '', 10)), '204');
  assert.equal(formatStatusLabel(timeout()), 'TIMEOUT');
  assert.equal(formatStatusLabel(network()), 'ERROR');
  assert.equal(formatStatusLabel(http(200, 'OK\u001b[31m', 10)), '200 OK [31m');
});

test('getWorkingApis returns only 2xx URLs in their original order', () => {
  const results = [
    http(200, 'OK', 10, 'https://api.example.com/first'),
    http(404, 'Not Found', 10, 'https://api.example.com/missing'),
    http(204, 'No Content', 10, 'https://api.example.com/second'),
    timeout('https://api.example.com/slow'),
    http(500, 'Server Error', 10, 'https://api.example.com/failed'),
    network('https://api.example.com/down'),
  ];

  assert.deepEqual(getWorkingApis(results), [
    'https://api.example.com/first',
    'https://api.example.com/second',
  ]);
  assert.deepEqual(getWorkingApis([]), []);
});

test('summarizeResults counts successes and failures and averages HTTP durations only', () => {
  const summary = summarizeResults(
    [
      http(200, 'OK', 100),
      http(201, 'Created', 200),
      http(301, 'Moved Permanently', 300),
      http(404, 'Not Found', 400),
      http(500, 'Internal Server Error', 500),
      timeout(),
      network(),
    ],
    1500,
  );

  assert.deepEqual(summary, {
    total: 7,
    successful: 2,
    failed: 5,
    averageResponseTimeMs: 300,
    totalDurationMs: 1500,
  });
});

test('summarizeResults rounds the average and reports null when no HTTP response arrived', () => {
  assert.deepEqual(
    summarizeResults(
      [
        http(200, 'OK', 100),
        http(200, 'OK', 101),
        timeout(),
      ],
      12.6,
    ),
    {
      total: 3,
      successful: 2,
      failed: 1,
      averageResponseTimeMs: 101,
      totalDurationMs: 13,
    },
  );

  assert.deepEqual(summarizeResults([timeout(), network()], 50), {
    total: 2,
    successful: 0,
    failed: 2,
    averageResponseTimeMs: null,
    totalDurationMs: 50,
  });
});

test('summarizeResults handles empty results and validates its input', () => {
  assert.deepEqual(summarizeResults([], 0), {
    total: 0,
    successful: 0,
    failed: 0,
    averageResponseTimeMs: null,
    totalDurationMs: 0,
  });

  assert.throws(() => summarizeResults(null), TypeError);
});
