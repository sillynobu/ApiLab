import pc from 'picocolors';

/**
 * Decide whether ANSI colors should be written to a stream.
 * Piped output is plain by default. NO_COLOR always wins; FORCE_COLOR can
 * explicitly enable colors for a non-TTY capture.
 */
export function shouldUseColor(stream = process.stdout, env = process.env) {
  if (Object.hasOwn(env, 'NO_COLOR')) {
    return false;
  }

  if (Object.hasOwn(env, 'FORCE_COLOR')) {
    return env.FORCE_COLOR !== '0';
  }

  if (env.TERM === 'dumb') {
    return false;
  }

  return Boolean(stream?.isTTY);
}

export function createPalette(enabled) {
  const colors = pc.createColors(Boolean(enabled));

  return {
    enabled: Boolean(enabled),
    bold: colors.bold,
    dim: colors.dim,
    cyan: colors.cyan,
    green: colors.green,
    yellow: colors.yellow,
    red: colors.red,
  };
}
