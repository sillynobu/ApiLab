import Table from 'cli-table3';
import { createPalette } from './colors.js';
import { formatStatusLabel, getStatusTone } from './results.js';
import { sanitizeForTerminal } from './sanitize.js';

const DEFAULT_PALETTE = createPalette(false);

export function formatResponseTime(durationMs) {
  if (!Number.isFinite(durationMs)) {
    return '-';
  }

  return `${Math.max(0, Math.round(durationMs))}ms`;
}

export function formatDuration(durationMs) {
  if (!Number.isFinite(durationMs)) {
    return '-';
  }

  const rounded = Math.max(0, Math.round(durationMs));
  if (rounded < 1000) {
    return `${rounded}ms`;
  }

  return `${(rounded / 1000).toFixed(2)}s`;
}

function colorizeStatus(label, tone, colors) {
  switch (tone) {
    case 'success':
      return colors.green(label);
    case 'warning':
      return colors.yellow(label);
    default:
      return colors.red(label);
  }
}

export function renderResultsTable(results, { colors = DEFAULT_PALETTE } = {}) {
  if (!Array.isArray(results)) {
    throw new TypeError('results must be an array.');
  }

  const table = new Table({
    head: [
      colors.bold('STATUS'),
      colors.bold('RESPONSE TIME'),
      colors.bold('API URL'),
    ],
    colAligns: ['left', 'right', 'left'],
    style: {
      head: [],
      border: [],
      compact: true,
      'padding-left': 1,
      'padding-right': 1,
    },
    wordWrap: false,
  });

  for (const result of results) {
    const label = formatStatusLabel(result);
    const status = colorizeStatus(label, getStatusTone(result), colors);

    table.push([
      status,
      formatResponseTime(result.durationMs),
      sanitizeForTerminal(result.url),
    ]);
  }

  return table.toString();
}
