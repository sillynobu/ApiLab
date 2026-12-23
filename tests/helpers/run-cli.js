import { spawn } from 'node:child_process';
import { Readable, Writable } from 'node:stream';
import { fileURLToPath } from 'node:url';
import { runCli } from '../../src/cli.js';
import { createClipboard } from '../../src/clipboard.js';
import { VERSION } from '../../src/constants.js';

const ENTRY_POINT = fileURLToPath(new URL('../../src/index.js', import.meta.url));
const PROJECT_ROOT = fileURLToPath(new URL('../../', import.meta.url));

function createOutputCapture() {
  const chunks = [];
  const stream = new Writable({
    write(chunk, _encoding, callback) {
      chunks.push(Buffer.from(chunk));
      callback();
    },
  });
  stream.isTTY = false;
  return {
    stream,
    text: () => Buffer.concat(chunks).toString('utf8'),
  };
}

export async function runCliInProcess({
  input = '',
  args = [],
  env = { NO_COLOR: '1' },
  fetchImpl = globalThis.fetch,
  clipboardWriter = async () => {},
  platform = 'win32',
} = {}) {
  const stdin = Readable.from(input === '' ? [] : [input]);
  stdin.isTTY = false;

  const stdout = createOutputCapture();
  const stderr = createOutputCapture();

  const clipboardWrites = [];
  let clipboardInvocations = 0;

  const baseClipboard = createClipboard({
    write: async (text) => {
      clipboardWrites.push(text);
      await clipboardWriter(text);
    },
    platform,
  });

  const clipboard = {
    async copy(urls) {
      clipboardInvocations += 1;
      return baseClipboard.copy(urls);
    },
  };

  const exitCode = await runCli({
    argv: args,
    stdin,
    stdout: stdout.stream,
    stderr: stderr.stream,
    env,
    fetchImpl,
    clipboard,
    version: VERSION,
  });

  return {
    exitCode,
    stdout: stdout.text(),
    stderr: stderr.text(),
    clipboardWrites,
    clipboardInvocations,
  };
}

export function runExecutable(
  args = [],
  { input = '', env = {}, cwd = PROJECT_ROOT } = {},
) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [ENTRY_POINT, ...args], {
      cwd,
      env: { ...process.env, NO_COLOR: '1', ...env },
      stdio: ['pipe', 'pipe', 'pipe'],
    });

    const stdout = [];
    const stderr = [];

    child.stdout.on('data', (chunk) => stdout.push(chunk));
    child.stderr.on('data', (chunk) => stderr.push(chunk));
    child.on('error', reject);
    child.on('close', (code, signal) => {
      resolve({
        code,
        signal,
        stdout: Buffer.concat(stdout).toString('utf8'),
        stderr: Buffer.concat(stderr).toString('utf8'),
      });
    });

    if (input !== '') {
      child.stdin.write(input);
    }
    child.stdin.end();
  });
}
