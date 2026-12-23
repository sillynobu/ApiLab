#!/usr/bin/env node
import { runCli } from './cli.js';
import { EXIT_CODES } from './constants.js';

process.once('SIGINT', () => {
  process.stderr.write('\nCancelled.\n');
  process.exit(EXIT_CODES.INTERRUPTED);
});

try {
  process.exitCode = await runCli();
} catch {
  // Never print stack traces or raw error objects: they can contain the URLs
  // a user entered. Unexpected failures use a generic message and exit code 1.
  process.stderr.write(
    'ApiLab encountered an unexpected error and could not complete.\n',
  );
  process.exitCode = EXIT_CODES.ERROR;
}
