import readline from 'node:readline';
import { testApis } from './api-tester.js';
import { ClipboardError, createClipboard } from './clipboard.js';
import { createPalette, shouldUseColor } from './colors.js';
import { EXIT_CODES, VERSION } from './constants.js';
import { formatHelp, parseCliOptions, UsageError } from './options.js';
import { getWorkingApis, summarizeResults } from './results.js';
import { sanitizeForTerminal } from './sanitize.js';
import { formatDuration, renderResultsTable } from './table.js';
import { parseApiInput } from './url-input.js';

const BANNER_INNER_WIDTH = 46;

function plural(count, singular, pluralForm = `${singular}s`) {
  return count === 1 ? singular : pluralForm;
}

export function renderBanner(colors) {
  const title = 'ApiLab';
  const tagline = 'Interactive API testing in your terminal';
  const spacing = (length) =>
    ' '.repeat(Math.max(0, BANNER_INNER_WIDTH - 2 - length));

  return [
    colors.cyan(`┌${'─'.repeat(BANNER_INNER_WIDTH)}┐`),
    `${colors.cyan('│')}  ${colors.bold(title)}${spacing(title.length)}${colors.cyan('│')}`,
    `${colors.cyan('│')}  ${tagline}${spacing(tagline.length)}${colors.cyan('│')}`,
    colors.cyan(`└${'─'.repeat(BANNER_INNER_WIDTH)}┘`),
  ].join('\n');
}

export function formatSkipNotices(parsedInput) {
  const { invalid, invalidCount, duplicates } = parsedInput;
  const notices = [];

  if (invalidCount > 0) {
    const parts = [];

    if (invalid.malformed > 0) {
      parts.push(
        `${invalid.malformed} ${plural(invalid.malformed, 'malformed URL')}`,
      );
    }

    if (invalid['unsupported-scheme'] > 0) {
      parts.push(
        `${invalid['unsupported-scheme']} ${plural(invalid['unsupported-scheme'], 'unsupported scheme')} (only http:// and https:// are supported)`,
      );
    }

    if (invalid.credentials > 0) {
      parts.push(
        `${invalid.credentials} ${plural(invalid.credentials, 'URL')} containing embedded credentials`,
      );
    }

    notices.push(
      `Skipped ${invalidCount} ${plural(invalidCount, 'invalid line')}: ${parts.join('; ')}.`,
    );
  }

  if (duplicates > 0) {
    notices.push(`Ignored ${duplicates} ${plural(duplicates, 'duplicate URL')}.`);
  }

  return notices;
}

export function formatSummary(summary, colors) {
  const average =
    summary.averageResponseTimeMs === null
      ? '-'
      : formatDuration(summary.averageResponseTimeMs);

  const rows = [
    ['Total APIs tested', String(summary.total)],
    [
      'Successful APIs',
      summary.successful > 0
        ? colors.green(String(summary.successful))
        : String(summary.successful),
    ],
    [
      'Failed APIs',
      summary.failed > 0
        ? colors.red(String(summary.failed))
        : String(summary.failed),
    ],
    ['Average response time', average],
    ['Total testing duration', formatDuration(summary.totalDurationMs)],
  ];

  const labelWidth = Math.max(...rows.map(([label]) => label.length));
  const lines = [colors.bold('Summary')];

  for (const [label, value] of rows) {
    lines.push(`  ${label.padEnd(labelWidth)}  ${value}`);
  }

  return lines.join('\n');
}

/**
 * Run the interactive CLI. Returns a process exit code instead of exiting so
 * the orchestration can be exercised in tests with injected streams.
 */
export async function runCli({
  argv = process.argv.slice(2),
  stdin = process.stdin,
  stdout = process.stdout,
  stderr = process.stderr,
  env = process.env,
  fetchImpl = globalThis.fetch,
  clipboard = createClipboard({ platform: process.platform }),
  version = VERSION,
} = {}) {
  const colors = createPalette(shouldUseColor(stdout, env));

  let cliOptions;
  try {
    cliOptions = parseCliOptions(argv);
  } catch (error) {
    if (error instanceof UsageError) {
      stderr.write(`${colors.red('Error:')} ${error.message}\n`);
      return EXIT_CODES.ERROR;
    }
    throw error;
  }

  if (cliOptions.help) {
    stdout.write(formatHelp());
    return EXIT_CODES.SUCCESS;
  }

  if (cliOptions.version) {
    stdout.write(`${version}\n`);
    return EXIT_CODES.SUCCESS;
  }

  const interactive = Boolean(stdin.isTTY && stdout.isTTY);

  stdout.write(`${renderBanner(colors)}\n\n`);
  stdout.write('Paste API URLs, one per line.\n');
  stdout.write(
    'Press Enter to move to a new line. Submit by entering an empty line.\n\n',
  );

  const rl = readline.createInterface({
    input: stdin,
    output: stdout,
    terminal: interactive,
    crlfDelay: Infinity,
  });

  if (interactive) {
    rl.on('SIGINT', () => {
      process.emit('SIGINT');
    });
  }

  const lineIterator = rl[Symbol.asyncIterator]();

  async function nextLine(promptText) {
    if (interactive) {
      rl.setPrompt(promptText);
      rl.prompt();
    }

    const { value, done } = await lineIterator.next();
    return done ? null : value;
  }

  try {
    const lines = [];

    while (true) {
      const line = await nextLine(colors.cyan('› '));

      if (line === null) {
        break;
      }

      if (line.trim() === '') {
        break;
      }

      lines.push(line);
    }

    const parsedInput = parseApiInput(lines);

    for (const notice of formatSkipNotices(parsedInput)) {
      stdout.write(`${colors.yellow('!')} ${notice}\n`);
    }

    if (parsedInput.urls.length === 0) {
      stdout.write(
        `${colors.red('✖')} No valid API URLs were provided. Nothing was tested.\n`,
      );
      return EXIT_CODES.ERROR;
    }

    const apiCount = parsedInput.urls.length;
    stdout.write(
      `Testing ${apiCount} ${plural(apiCount, 'API')} (concurrency ${cliOptions.concurrency}, timeout ${formatDuration(cliOptions.timeoutMs)})...\n`,
    );

    const { results, durationMs } = await testApis(parsedInput.urls, {
      concurrency: cliOptions.concurrency,
      timeoutMs: cliOptions.timeoutMs,
      fetchImpl,
    });

    const summary = summarizeResults(results, durationMs);

    stdout.write(`\n${renderResultsTable(results, { colors })}\n\n`);
    stdout.write(`${formatSummary(summary, colors)}\n\n`);

    const workingApis = getWorkingApis(results);
    stdout.write(`${colors.bold('WORKING APIS')}\n`);

    if (workingApis.length === 0) {
      stdout.write('  No working APIs found (no 2xx responses).\n');
      return EXIT_CODES.SUCCESS;
    }

    for (const [index, url] of workingApis.entries()) {
      stdout.write(`  ${index + 1}. ${sanitizeForTerminal(url)}\n`);
    }

    stdout.write('\n');
    stdout.write(`${colors.bold('What would you like to do?')}\n`);
    stdout.write('  1. [ Copy All Working APIs ]\n');
    stdout.write('  2. Exit\n');

    let action = 'exit';
    while (true) {
      const selection = await nextLine(colors.cyan('Select an option [1]: '));

      if (selection === null) {
        action = 'exit';
        break;
      }

      const choice = selection.trim();
      if (choice === '' || choice === '1') {
        action = 'copy';
        break;
      }

      if (choice === '2') {
        action = 'exit';
        break;
      }

      stdout.write('Please enter 1 or 2.\n');
    }

    if (action === 'exit') {
      return EXIT_CODES.SUCCESS;
    }

    try {
      const { count } = await clipboard.copy(workingApis);
      stdout.write(
        `${colors.green('✔')} Copied ${count} working ${plural(count, 'API')} to the clipboard.\n`,
      );
      return EXIT_CODES.SUCCESS;
    } catch (error) {
      const message =
        error instanceof ClipboardError
          ? error.message
          : 'Could not copy to the clipboard.';
      stdout.write(`${colors.red('✖')} ${message}\n`);
      return EXIT_CODES.ERROR;
    }
  } finally {
    rl.close();
  }
}
