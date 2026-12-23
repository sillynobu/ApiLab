import clipboardy from 'clipboardy';

export class ClipboardError extends Error {
  constructor(message, options) {
    super(message, options);
    this.name = 'ClipboardError';
  }
}

export function clipboardHelpMessage(platform = process.platform) {
  switch (platform) {
    case 'win32':
      return 'Could not copy to the clipboard. Make sure ApiLab is running in an interactive Windows desktop session.';
    case 'darwin':
      return 'Could not copy to the clipboard. Make sure pbcopy is available in this session.';
    case 'linux':
      return 'Could not copy to the clipboard. A graphical display session is required (X11, or Wayland with wl-clipboard installed).';
    default:
      return 'Could not copy to the clipboard on this platform.';
  }
}

export function formatClipboardPayload(urls) {
  if (!Array.isArray(urls) || urls.length === 0) {
    throw new ClipboardError('No working APIs to copy.');
  }

  for (const url of urls) {
    if (typeof url !== 'string' || url === '' || /[\r\n]/.test(url)) {
      throw new ClipboardError('Refusing to copy invalid clipboard data.');
    }
  }

  return urls.join('\n');
}

/**
 * Create a clipboard adapter. The writer is injectable so tests and callers
 * can avoid touching the operating system clipboard.
 */
export function createClipboard({
  write = (text) => clipboardy.write(text),
  platform = process.platform,
} = {}) {
  if (typeof write !== 'function') {
    throw new TypeError('write must be a function.');
  }

  return {
    async copy(urls) {
      const text = formatClipboardPayload(urls);

      try {
        await write(text);
      } catch (error) {
        throw new ClipboardError(clipboardHelpMessage(platform), {
          cause: error,
        });
      }

      return { count: urls.length };
    },
  };
}
