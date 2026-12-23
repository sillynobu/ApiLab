import { parseArgs } from 'node:util';
import {
  APP_NAME,
  DEFAULT_CONCURRENCY,
  DEFAULT_TIMEOUT_MS,
  MAX_CONCURRENCY,
  MAX_TIMEOUT_MS,
  MIN_CONCURRENCY,
  MIN_TIMEOUT_MS,
} from './constants.js';

export class UsageError extends Error {
  constructor(message) {
    super(message);
    this.name = 'UsageError';
  }
}

const HELP_TEXT = `Usage: apilab [options]

${APP_NAME} - Interactive API testing from your terminal.

Options:
  -h, --help             Show this help and exit
  -v, --version          Show the version and exit
      --concurrency <n>  Maximum simultaneous requests (${MIN_CONCURRENCY}-${MAX_CONCURRENCY}, default: ${DEFAULT_CONCURRENCY})
      --timeout <ms>     Per-request timeout in milliseconds (${MIN_TIMEOUT_MS}-${MAX_TIMEOUT_MS}, default: ${DEFAULT_TIMEOUT_MS})

Examples:
  apilab
  apilab --concurrency 3 --timeout 5000
`;

export function formatHelp() {
  return HELP_TEXT;
}

function parseBoundedInteger(rawValue, optionName, min, max, fallback) {
  if (rawValue === undefined) {
    return fallback;
  }

  const message = `Invalid value for --${optionName}. Expected a whole number from ${min} to ${max}.`;

  if (typeof rawValue !== 'string' || !/^\d+$/.test(rawValue)) {
    throw new UsageError(message);
  }

  const value = Number(rawValue);
  if (!Number.isSafeInteger(value) || value < min || value > max) {
    throw new UsageError(message);
  }

  return value;
}

function parseErrorMessage(error) {
  switch (error?.code) {
    case 'ERR_PARSE_ARGS_UNKNOWN_OPTION':
      return 'Unknown option. Run "apilab --help" for usage.';
    case 'ERR_PARSE_ARGS_UNEXPECTED_POSITIONAL':
      return 'URLs are entered inside ApiLab, not as command-line arguments. Run "apilab --help" for usage.';
    case 'ERR_PARSE_ARGS_INVALID_OPTION_VALUE':
      return 'An option is missing its value. Run "apilab --help" for usage.';
    default:
      return 'Invalid command-line arguments. Run "apilab --help" for usage.';
  }
}

export function parseCliOptions(argv) {
  if (!Array.isArray(argv)) {
    throw new TypeError('argv must be an array.');
  }

  let parsed;
  try {
    parsed = parseArgs({
      args: argv,
      options: {
        help: { type: 'boolean', short: 'h' },
        version: { type: 'boolean', short: 'v' },
        concurrency: { type: 'string' },
        timeout: { type: 'string' },
      },
      strict: true,
      allowPositionals: false,
    });
  } catch (error) {
    throw new UsageError(parseErrorMessage(error));
  }

  const defaults = {
    concurrency: DEFAULT_CONCURRENCY,
    timeoutMs: DEFAULT_TIMEOUT_MS,
  };

  if (parsed.values.help) {
    return { help: true, version: false, ...defaults };
  }

  if (parsed.values.version) {
    return { help: false, version: true, ...defaults };
  }

  return {
    help: false,
    version: false,
    concurrency: parseBoundedInteger(
      parsed.values.concurrency,
      'concurrency',
      MIN_CONCURRENCY,
      MAX_CONCURRENCY,
      DEFAULT_CONCURRENCY,
    ),
    timeoutMs: parseBoundedInteger(
      parsed.values.timeout,
      'timeout',
      MIN_TIMEOUT_MS,
      MAX_TIMEOUT_MS,
      DEFAULT_TIMEOUT_MS,
    ),
  };
}
