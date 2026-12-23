# Contributing to ApiLab

Thank you for considering a contribution to ApiLab. This document explains how to set up the project, run tests, propose changes, and submit a pull request.

## Before you start

- Read [README.md](README.md) to understand the implemented behavior and scope.
- Read [SECURITY.md](SECURITY.md) for how to report vulnerabilities privately. Do not report security vulnerabilities in public issues or pull requests.
- Check existing issues and pull requests before starting work to avoid duplicates.
- For larger changes, open an issue first so the approach can be discussed.

## Scope and design expectations

ApiLab is intentionally a small, one-shot GET checker for URLs that users explicitly enter. Contributions should preserve these properties:

- **Explicit URLs only.** No endpoint discovery, crawling, port scanning, credential guessing, or background network requests.
- **No telemetry or tracking.** Do not add analytics, crash reporting, update checks, or data collection.
- **No URL persistence.** Do not write entered URLs, credentials, or results to disk or logs.
- **Privacy by default.** Do not add personal information, real API keys, private API URLs, local paths, or developer-specific configuration.
- **Safe terminal output.** Sanitize untrusted text such as HTTP reason phrases before printing it; do not echo invalid input or rejected arguments.
- **Failure isolation.** One failing, slow, or unreachable API must not stop tests for other URLs.
- **No new required setup steps.** The application should continue to run with `npm install`, `npm link`, and `apilab` on Node.js 22 or newer.
- **Keep dependencies small.** Prefer Node.js built-ins. Any new runtime dependency must be justified, actively maintained, and reflected in `package.json`, `package-lock.json`, the README dependencies section, and `docs/VERIFICATION.md`.

## Development setup

The commands below use `YOUR_USERNAME` as a placeholder; replace it with the GitHub account or organization hosting the repository or your fork.

1. Fork the repository on GitHub.
2. Clone your fork and enter the directory:

   ```sh
   git clone https://github.com/YOUR_USERNAME/ApiLab.git
   cd ApiLab
   ```

3. Install the locked dependency tree (requires Node.js 22 or newer and npm):

   ```sh
   npm ci
   ```

   `npm install` also works for day-to-day development.

4. Register the local command for manual testing:

   ```sh
   npm link
   apilab --version
   ```

   You can also run the CLI directly with `npm start` or `node src/index.js` without linking.

## Running tests

Run the automated test suite from the repository root:

```sh
npm test
```

This invokes `node --test "tests/*.test.js"` and uses only local mock HTTP servers and injected clipboard writers. Do not change tests to call real external APIs, require credentials, or write to the real system clipboard.

Run the coverage report:

```sh
npm run test:coverage
```

The test runner and coverage output are built into Node.js; no extra test dependency is required.

When changing user-facing behavior, also run the CLI manually with `npm start` or `apilab` and verify the rendered output, prompts, and exit codes. Use reserved example domains such as `api.example.com`, never real private APIs.

## Making changes

1. Create a topic branch from the default branch:

   ```sh
   git checkout -b feature/short-description
   ```

2. Make the smallest focused change that solves the problem.
3. Add or update tests for the behavior you changed. See the testing notes below.
4. Update the documentation when behavior, options, output, dependencies, or structure changes.
5. Run `npm test` and review any failures before committing.

### Where the code lives

| File | Responsibility |
| --- | --- |
| `src/index.js` | Executable entry point, `Ctrl+C` handling, top-level error boundary. |
| `src/cli.js` | Readline flow, banner, notices, summary and copy menu. |
| `src/api-tester.js` | Fetch GET request, timeout, failure classification, worker pool. |
| `src/url-input.js` | URL validation, normalization, rejection reasons, de-duplication. |
| `src/results.js` | `2xx` classification, status labels and tones, working API list, summary math. |
| `src/table.js` | Table layout and duration formatting. |
| `src/clipboard.js` | Clipboard adapter, payload validation, safe error messages. |
| `src/options.js` | CLI option parsing and help text. |
| `src/colors.js` | Color policy and palette wrapper. |
| `src/sanitize.js` | Terminal sanitization. |
| `src/constants.js` | Version, limits, user agent, exit codes. |

Keep responsibilities separated. Business logic such as validation and summary calculation belongs in its own module so it can be tested without a terminal or network.

### Testing notes

- HTTP tests belong in `tests/api-tester.test.js` or `tests/cli.test.js` and must use `tests/helpers/test-server.js` (a server bound to `127.0.0.1` on an OS-assigned port) or an injected `fetchImpl`.
- CLI orchestration tests can use `runCliInProcess` from `tests/helpers/run-cli.js` to run the real `runCli` with captured streams and an injected clipboard writer.
- Executable-level tests belong in `tests/executable.test.js` and use `runExecutable` to spawn `src/index.js` with `process.execPath`.
- Do not assume that concurrent requests arrive at a mock server in a particular order. Results are guaranteed to be shown in input order, but requests dispatched in the same concurrency wave can reach the server in either order.
- Use `AbortSignal`/timeouts or the existing server routes instead of adding long sleeps.
- Keep tests deterministic on Windows, Linux, and macOS. Avoid platform-specific paths, shell commands, and assumptions about the system clipboard.

## Documentation requirements

Documentation is part of the change. README content must stay aligned with the implementation and `package.json`:

- Document only implemented and tested flags, options, and behavior.
- Do not invent badges, download counts, stars, screenshots, or platform support.
- Clearly label placeholders such as `YOUR_USERNAME` and `YOUR NAME`; do not present them as real values.
- Use generic example domains only (`example.com` subdomains); never include real private API URLs, tokens, personal usernames, local paths, or machine names.
- If you change an example error message or terminal output, update the matching README section and `docs/VERIFICATION.md`.
- If a feature cannot be verified in your environment, say so explicitly instead of claiming support.
- Every command documented in the README must be executed and verified. Update the verification checklist in `docs/VERIFICATION.md` with the evidence.

## Submitting a pull request

1. Review your diff for unrelated changes, debug output, and accidental sensitive data.
2. Run the tests again:

   ```sh
   npm test
   ```

3. Commit your changes with a clear message describing what changed and why.
4. Push your topic branch to your fork:

   ```sh
   git push -u origin feature/short-description
   ```

5. Open a pull request against the repository's default branch. In the description, include:
   - a summary of the change and the problem it solves;
   - the tests and manual checks you ran;
   - any documentation updated;
   - any behavior that could not be verified in your environment.

Pull requests should be focused and include tests and documentation updates. Maintainers may ask for changes to keep the project minimal, accurate, and safe.

## Reporting security issues

Do not open a public issue or pull request for a security vulnerability. Follow the private reporting process in [SECURITY.md](SECURITY.md).
