# ApiLab Verification Checklist

This internal verification record maps each documented README feature to its source file and to automated or manual evidence. It is shipped alongside the README so the release claims can be checked against actual execution.

## Verification environment

- **Windows:** Windows 10 x64 (build 19045); Node.js `22.20.0` and `24.18.0`; npm `11.16.0`; Git `2.55.0`.
- **Published repository:** `https://github.com/sillynobu/ApiLab` (public, default branch `main`). The GitHub clone and `npm install -g github:sillynobu/ApiLab` checks were run against commit `cf26ac2`; later repository edits in this documentation pass are documentation-only.
- **Linux:** Alpine Linux `3.23` under WSL (headless); Node.js `24.24.0`. The automated suite available at that point (75 tests) was run against the working tree using the repository's existing `node_modules` (installed on Windows; the runtime dependencies are pure JavaScript for these tests); no graphical display or system clipboard was available. The npm install workflow was not separately executed inside this minimal WSL environment.
- **macOS:** Not available in this environment.
- **Network:** Automated tests and documentation captures used local mock HTTP servers only. No real external API or private service was contacted.

## Required README sections (22)

| # | Required section | README heading | Status | Evidence |
| --- | --- | --- | --- | --- |
| 1 | Project title and description | `1. Project title and description` | PASS | H1 plus description match `package.json` name, bin, version, and implemented behavior. |
| 2 | Actual implemented features | `2. Features` | PASS | Each feature is listed in the feature checklist below. |
| 3 | Prerequisites and supported Node.js versions | `3. Prerequisites and supported Node.js versions` | PASS | Matches `engines.node >=22`; tests passed on Node 22.20.0, 24.18.0 (Windows), and 24.24.0 (Linux). |
| 4 | Installation instructions | `4. Installation` | PASS | Fresh `git clone https://github.com/sillynobu/ApiLab.git` succeeded; `npm ci` (59 packages) and `npm test` (76/76) passed; local `npm install` and `npm link` workflows also verified. |
| 5 | Global installation instructions | `5. Global installation` | PASS | `npm install -g github:sillynobu/ApiLab` installed into an isolated prefix (60 packages); installed shim passed `--version`, `--help`, and a piped local-mock run. `npm install -g .` also verified. |
| 6 | Exact commands for launching ApiLab | `6. Launch commands` | PASS | `apilab`, `apilab --help`, `apilab --version`, `apilab --concurrency 3 --timeout 5000`, `npm start`, and `node src/index.js` verified. |
| 7 | Complete usage instructions | `7. Usage` | PASS | Options, interactive flow, example output, exit codes, and color control match source and tests. |
| 8 | Step-by-step explanation of entering API URLs | `8. Entering API URLs step by step` | PASS | Prompt, validation, normalization, duplicate handling, and notices match `src/cli.js` and `src/url-input.js`; covered by tests. |
| 9 | How to finish API input using an empty line | `9. Finishing input with an empty line` | PASS | Blank-line submit verified by CLI and executable tests; EOF behavior verified by CLI test. |
| 10 | How API testing works | `10. How API testing works` | PASS | GET, redirects, headers, response-body cancellation, timing, timeout, worker pool, and duration match `src/api-tester.js`; covered by tests. |
| 11 | Explanation of every possible status | `11. Status reference` | PASS | `2xx`, `3xx`, `4xx`, `5xx`, `TIMEOUT`, and `ERROR` tones/labels match `src/results.js`, `src/table.js`, and tests. |
| 12 | Explanation of the results table | `12. Results table` | PASS | Columns, alignment, compact layout, colors, and sanitization match `src/table.js`; covered by tests. |
| 13 | Summary explanation | `13. Summary` | PASS | Five summary rows, average exclusion rule, duration formatting, and no-working-API behavior match `src/results.js`, `src/table.js`, and `src/cli.js`; covered by tests. |
| 14 | How to copy working APIs | `14. Copying working APIs` | PASS | Working list, menu, payload, confirmations, and platform error messages match `src/cli.js` and `src/clipboard.js`; covered by tests and a real Windows clipboard check. |
| 15 | Error handling and troubleshooting | `15. Error handling and troubleshooting` | PASS | Messages and recovery steps match `src/options.js`, `src/cli.js`, `src/clipboard.js`, and `src/index.js`; covered by tests where reachable. |
| 16 | Supported operating systems | `16. Supported operating systems` | PASS | Verified/unverified status matches the platform matrix below. |
| 17 | Project structure | `17. Project structure` | PASS | Tree matches the actual repository files. |
| 18 | Dependencies | `18. Dependencies` | PASS | Runtime dependencies and ranges match `package.json` and `package-lock.json`. |
| 19 | Testing instructions | `19. Testing` | PASS | `npm test` and `npm run test:coverage` match scripts and executed results. |
| 20 | Contribution guidelines | `20. Contribution guidelines` | PASS | Links to `CONTRIBUTING.md`; fork/clone/install/test/PR workflow documented and local setup commands verified. |
| 21 | Security and privacy policy | `21. Security and privacy policy` | PASS | Matches `SECURITY.md`, source behavior, and privacy audit below. |
| 22 | License | `22. License` | PASS | MIT license text in `LICENSE` with `Copyright (c) 2026 nobu`; matches the `nobu` author in `package.json` and the README license section. |

## Feature-to-source-to-test checklist

| Feature | Source | Automated test / manual evidence | Result |
| --- | --- | --- | --- |
| Welcome banner and instructions | `src/cli.js` (`renderBanner`, `runCli`) | `tests/cli-format.test.js` (banner width/color), `tests/cli.test.js` (intro text), interactive ConPTY capture | PASS |
| Multi-line URL entry with `›` prompt and Enter for next line | `src/cli.js` (`runCli`) | Interactive ConPTY capture; `tests/cli.test.js`; `tests/executable.test.js` CRLF piped run | PASS |
| Blank/whitespace line submits input | `src/cli.js` | `tests/cli.test.js` (empty/whitespace-only, mixed run), manual PTY capture | PASS |
| Trim surrounding whitespace; reject internal whitespace | `src/url-input.js` (`parseApiUrl`) | `tests/url-input.test.js` | PASS |
| Accept only `http://` and `https://`; reject unsupported schemes | `src/url-input.js` | `tests/url-input.test.js`, `tests/cli.test.js` invalid-only run | PASS |
| Reject embedded credentials without echoing them | `src/url-input.js`, `src/cli.js` (`formatSkipNotices`) | `tests/url-input.test.js`, `tests/cli-format.test.js`, `tests/cli.test.js` invalid-only run | PASS |
| Normalize URLs and remove fragments | `src/url-input.js` | `tests/url-input.test.js` | PASS |
| De-duplicate normalized URLs, preserving order | `src/url-input.js`, `src/cli.js` | `tests/url-input.test.js`, `tests/cli-format.test.js`, `tests/cli.test.js` mixed run | PASS |
| Never test with no valid input; exit code 1 | `src/cli.js` | `tests/cli.test.js` empty/invalid-only, `tests/executable.test.js` empty stdin | PASS |
| Report skip counts without echoing invalid URLs/secrets | `src/cli.js`, `src/url-input.js` | `tests/cli.test.js` invalid-only and mixed run assertions | PASS |
| Native Fetch `GET` per explicit URL | `src/api-tester.js` (`testApi`) | `tests/api-tester.test.js` (method, URL, headers), `tests/cli.test.js` only-supplied-URLs | PASS |
| Capture status code and reason phrase | `src/api-tester.js`, `src/results.js` | `tests/api-tester.test.js` (200, 201, 204, 404, 418, 500), `tests/results.test.js` | PASS |
| Measure response time; do not download full body | `src/api-tester.js` | `tests/api-tester.test.js` (`/stream`, injected clock) | PASS |
| Follow redirects and report final response | `src/api-tester.js` | `tests/api-tester.test.js` (`/redirect`, `/redirect-chain`, `/redirect-to-missing`), `tests/cli.test.js` | PASS |
| Redirect loop treated as network failure | `src/api-tester.js` | `tests/api-tester.test.js` (`/redirect-loop`) | PASS |
| Per-request timeout detection and abort | `src/api-tester.js` | `tests/api-tester.test.js` (`/slow`, never-settling fetch) | PASS |
| Network/connection failures isolated | `src/api-tester.js`, `src/results.js` | `tests/api-tester.test.js` (refused port, injected failure), `tests/cli.test.js` mixed failures | PASS |
| Individual failures do not stop other tests | `src/api-tester.js`, `src/cli.js` | `tests/api-tester.test.js` isolated mix, `tests/cli.test.js` mixed run | PASS |
| Configurable concurrency with bounded worker pool | `src/api-tester.js`, `src/options.js` | `tests/options.test.js`, `tests/api-tester.test.js` `/hold` max-active check and order check | PASS |
| Configurable per-request timeout | `src/options.js`, `src/api-tester.js` | `tests/options.test.js`, `tests/api-tester.test.js`, `tests/executable.test.js` (`--timeout 200 --concurrency 2`) | PASS |
| Only explicitly supplied URLs requested | `src/cli.js`, `src/api-tester.js` | `tests/cli.test.js` request-log assertion; code review confirms no discovery/telemetry | PASS |
| Results table columns `STATUS`, `RESPONSE TIME`, `API URL` | `src/table.js` | `tests/table.test.js`, `tests/cli.test.js`, `tests/executable.test.js` | PASS |
| Response time formatting (`NNms`, `-` for failures) | `src/table.js` | `tests/table.test.js`, `tests/cli.test.js` TIMEOUT row | PASS |
| Colors: green 2xx, yellow 3xx/4xx, red 5xx/timeouts/errors | `src/table.js`, `src/results.js`, `src/colors.js` | `tests/results.test.js`, `tests/table.test.js` ANSI assertions, `tests/colors.test.js` | PASS |
| Color environment policy (`NO_COLOR`, `FORCE_COLOR`, `TERM=dumb`, TTY) | `src/colors.js` | `tests/colors.test.js`; forced-color piped run inspected for ANSI codes and alignment | PASS |
| Summary rows and calculations | `src/results.js`, `src/cli.js`, `src/table.js` | `tests/results.test.js`, `tests/cli-format.test.js`, `tests/cli.test.js`, `tests/executable.test.js` | PASS |
| Average excludes `TIMEOUT` and `ERROR`; `-` if no HTTP response | `src/results.js`, `src/cli.js` | `tests/results.test.js`, `tests/cli-format.test.js` | PASS |
| Duration formatting (`ms` below 1000, `s` with 2 decimals) | `src/table.js` | `tests/table.test.js`, `tests/cli-format.test.js` | PASS |
| `WORKING APIS` list only 2xx URLs in input order | `src/results.js` (`getWorkingApis`), `src/cli.js` | `tests/results.test.js`, `tests/cli.test.js`, README capture | PASS |
| No working APIs: message, no menu, exit 0 | `src/cli.js` | `tests/cli.test.js` no-2xx run | PASS |
| Copy menu with default copy, explicit `1`, exit `2`, invalid re-prompt | `src/cli.js` | `tests/cli.test.js` copy, singular copy, invalid selection; manual PTY capture | PASS |
| EOF at copy menu exits without copying; EOF during input submits | `src/cli.js` | `tests/cli.test.js` EOF test | PASS |
| Clipboard payload has every URL on its own line | `src/clipboard.js` (`formatClipboardPayload`) | `tests/clipboard.test.js`, `tests/cli.test.js` clipboard writes; real Windows clipboard copy | PASS |
| Clipboard rejects empty or CR/LF-containing payloads | `src/clipboard.js` | `tests/clipboard.test.js` | PASS |
| Clipboard success confirmation with correct pluralization | `src/cli.js` | `tests/cli.test.js` (1 and 2 URLs), manual PTY capture | PASS |
| Clipboard failures handled gracefully with platform guidance, exit 1 | `src/clipboard.js`, `src/cli.js` | `tests/clipboard.test.js` (win32/darwin/linux/other messages), `tests/cli.test.js` Linux failure, real clipboard behavior manually verified on Windows | PASS |
| `Ctrl+C` prints `Cancelled.` and exits 130 | `src/index.js`, `src/cli.js` | Manual ConPTY check with both Ctrl+C byte and console interrupt; process exited 130. No automated test (remaining uncovered lines in `src/index.js`). | PASS (manual) |
| `--help` and `--version` | `src/options.js`, `src/cli.js`, `src/constants.js` | `tests/options.test.js`, `tests/cli.test.js`, `tests/executable.test.js`; global `apilab --help`/`--version` | PASS |
| Usage errors (unknown option, missing value, positional URL, invalid range) exit 1 without echo/stack | `src/options.js`, `src/cli.js` | `tests/options.test.js`, `tests/cli.test.js`, `tests/executable.test.js` | PASS |
| Unexpected internal errors use generic message only | `src/index.js` | `tests/executable.test.js` unexpected-error test (preload forces a write failure containing a marker and URL secret; stderr contains neither) | PASS |
| Terminal sanitization of URLs and remote reason phrases | `src/sanitize.js`, `src/table.js`, `src/results.js` | `tests/sanitize.test.js`, `tests/table.test.js`, `tests/results.test.js` | PASS |
| Clipboard error hides raw OS error | `src/clipboard.js` | `tests/clipboard.test.js`, `tests/cli.test.js` | PASS |
| No telemetry, persistence, cookies, authorization headers, or background requests | `src/api-tester.js`, `src/cli.js`, `src/index.js` | `tests/api-tester.test.js` header assertions; only-supplied-URLs test; manual source review | PASS (review + tests) |

## Command and installation verification

| Command / check | Evidence | Result |
| --- | --- | --- |
| `npm install` | Run in the project directory; installed 59 packages from the public npm registry (`package-lock.json` updated) with 0 reported vulnerabilities. | PASS |
| `npm ci` | Clean clone of the release commit: installed 59 packages from `package-lock.json` (exit 0); `node_modules/` remained untracked. | PASS |
| `npm test` | Windows Node `24.18.0`: 76/76 pass. Windows Node `22.20.0`: 76/76 pass. Alpine Linux WSL Node `24.24.0`: 75/75 pass (suite before the unexpected-error test was added). Clean clone on Windows Node `24.18.0`: 76/76 pass. | PASS |
| `npm run test:coverage` | Windows Node `24.18.0`: 98.37% line, 95.37% branch, 94.92% function across measured files. | PASS |
| `npm link` | Registers `apilab` via the `bin` entry; `apilab --version` prints `1.0.0` and exits 0. | PASS |
| `apilab` (interactive) | ConPTY interactive run with six generic example URLs, action `1`; exit 0; real clipboard copy confirmed; original clipboard restored. | PASS |
| `apilab --help` | Prints the documented usage text and exits 0. | PASS |
| `apilab --version` | Prints `1.0.0` and exits 0. | PASS |
| `apilab --concurrency 3 --timeout 5000` | Piped run against local mock route printed `Testing 1 API (concurrency 3, timeout 5.00s)...`, table, summary, and menu; exit 0. | PASS |
| `npm start` | Piped run against local mock route completed with table, summary, working list, menu; exit 0. | PASS |
| `node src/index.js` | Executable tests spawn this entry point via `process.execPath`; manual `node src/index.js --help` exited 0 and a piped `node src/index.js --concurrency 3 --timeout 5000` mock run exited 0. | PASS |
| `npm install -g .` | Verified in the default global prefix and in an isolated temporary prefix; `apilab --version` printed `1.0.0` and exited 0 from the installed copy. | PASS |
| `npm install -g . --prefix <temp>` | Installed `apilab`, `apilab.cmd`, and `apilab.ps1` shims in an isolated prefix; shim `--version` worked. | PASS |
| `npm install -g github:sillynobu/ApiLab` | Installed from the public GitHub repository into an isolated prefix (60 packages, exit 0). The installed `apilab.cmd` shim printed `1.0.0` for `--version`, printed the documented usage for `--help`, and completed a piped two-URL local-mock run (`200 OK`, `404 Not Found`, summary, `WORKING APIS`) with exit 0. | PASS |
| `npm pack --dry-run` / tarball contents | `npm pack --dry-run --json` listed 17 files (runtime docs + 11 source files + `package.json`); the built `apilab-1.0.0.tgz` installed into an isolated prefix and its shim passed `--version`, `--help`, and a piped mock run. Details below. | PASS |
| `npm audit --omit=dev` | `found 0 vulnerabilities` (exit 0). | PASS |
| `git clone` + `npm ci` + `npm test` from a clean clone | Clean clone of the local repository (final release commit), `npm ci` (59 packages), `npm test` 76/76 pass, `npm start` piped mock run exit 0, `git status --short` empty. Details below. | PASS |
| `apilab` / Ctrl+C behavior | Manual ConPTY checks: interactive flow completed; Ctrl+C produced `Cancelled.` and exit status 130. | PASS |
| Real clipboard copy on Windows | Manual desktop check: working URLs copied on separate lines, confirmation shown; original text clipboard restored without reading it into documentation. | PASS |

## Interactive and capture evidence

- The README example output was captured from an actual interactive `apilab --timeout 300` run through a Windows pseudo-terminal. The six generic `*.example.com` URLs were routed to a local mock HTTP server by a temporary test-only preload, so the CLI output is real and no external host was contacted. `NO_COLOR=1` kept the capture plain text. The final clipboard copy used the real system clipboard; the original clipboard contained only text formats and was restored after the run.
- The capture verified the banner, `›` prompts, blank-line submission, `Testing 6 APIs (concurrency 5, timeout 300ms)...` line, six table rows (`200 OK`, `200 OK`, `404 Not Found`, `500 Internal Server Error`, `TIMEOUT`, `ERROR`), summary values, `WORKING APIS` list, menu prompt, and `✔ Copied 2 working APIs to the clipboard.` confirmation, with exit status 0.
- Ctrl+C was exercised twice through the pseudo-terminal (sending the Ctrl+C byte and a console interrupt); both exited with status 130 and printed `Cancelled.`.
- A forced-color piped run (`FORCE_COLOR=1`, `NO_COLOR` unset) was inspected to confirm ANSI color codes and table alignment; automated tests cover the palette and table color mapping.

## Clean clone, packaging, and install evidence

- **Clean clone:** A fresh `git clone https://github.com/sillynobu/ApiLab.git` of commit `cf26ac2` in a temporary directory was installed with `npm ci --no-audit --no-fund` (59 packages, exit 0), then `npm test` passed all 76 tests (exit 0) and `git status --short` was empty. Earlier local clean-clone checks of the pre-publication commit also completed a piped `npm start` run against the local mock routes with exit 0. This verifies that ignored/generated files such as `node_modules/` are not needed in Git.
- **Package contents:** `npm pack --dry-run --json` and the built `apilab-1.0.0.tgz` contain exactly 17 entries: `CONTRIBUTING.md`, `LICENSE`, `README.md`, `SECURITY.md`, `docs/VERIFICATION.md`, `package.json`, and the 11 files under `src/`. Tests, dotfiles, logs, archives, and environment files are excluded by `.npmignore`; npm excludes `package-lock.json` from the published tarball automatically.
- **Tarball install:** `npm install -g <temp>/apilab-1.0.0.tgz --prefix <temp-prefix>` installed the tarball into an isolated prefix (60 packages including dependencies). The installed `apilab.cmd` shim printed `1.0.0` for `--version`, printed the documented help for `--help`, and completed a piped local-mock run (`Testing 1 API (concurrency 3, timeout 5.00s)...`, `200 OK`, summary, `WORKING APIS`) with exit 0. The installed tree contains `docs/VERIFICATION.md` and no `tests/` directory.
- **Git-protocol installs:** Before publication, `npm install -g git+file://<local-repository> --prefix <temp-prefix>` installed the package into an isolated prefix (60 packages), and its shim printed `1.0.0` and completed a piped local-mock run with exit 0. After publication, the actual `npm install -g github:sillynobu/ApiLab --prefix <temp-prefix>` install was also verified (see command table).
- **Lockfile and audit:** `package-lock.json` is lockfile version 3 with 60 package entries (root plus 59 resolved packages). The root entry matches `apilab@1.0.0`, MIT, and the three declared dependency ranges. All 59 `resolved` URLs point to `https://registry.npmjs.org/`. `npm audit --omit=dev` reported `found 0 vulnerabilities` (exit 0).

## Security and privacy audit

- **Tracked files:** `git ls-files` listed 35 files: source, tests, docs, package metadata/lockfile, and configuration dotfiles. No `node_modules/`, `.env*`, logs, coverage output, `*.tgz` archives, or editor directories are tracked. `git check-ignore -v` confirmed `.gitignore` ignores `node_modules/`, `.env`, `.env.local`, `coverage/lcov.info`, `dist/file`, `*.tgz`, `*.log`, `.vscode/`, and `.idea/`.
- **Tracked-file content scan:** All 35 files were scanned for Windows and Unix user paths, email addresses, common token/API-key prefixes, private-key blocks, IPv4 addresses, and developer username paths. No secrets, credentials, private keys, IP addresses, or absolute local paths were found. The only matches were the loopback address `127.0.0.1` in test/documentation guidance and reserved `example.com` username/password URL fixtures used to test credential rejection. Author identity appears intentionally in `package.json` and `LICENSE`.
- **Git history and metadata:** At the verified remote commit `cf26ac2`, history contains four commits authored and committed with the repository owner's configured GitHub identity; the owner's email address is present in the public commit metadata as a normal consequence of publishing with Git. All commit diffs were scanned; the only pattern matches were benign `127.0.0.1` loopback and reserved `example.com` fixture strings, with no secrets, tokens, private keys, or absolute local paths. `git fsck --full --no-reflogs` reported no errors or unreachable objects. The local `main` branch tracks `origin/main` at `https://github.com/sillynobu/ApiLab.git`, and the repository is public and pushed; nothing was published to npm.
- **Package and lockfile:** The packed tarball includes only the 17 documentation, metadata, and runtime source files listed above; `npm pack --dry-run` and the installed tarball were inspected. The lockfile contains only public npm registry URLs.
- **Release hygiene:** No destructive Git commands were used, no credentials or environment files exist in the working tree, and temporary test servers, capture harnesses, tarballs, and verification checkouts live outside the repository and are not tracked.

## Platform verification matrix

| Platform | Automated tests | CLI executable | Interactive TTY | Real clipboard |
| --- | --- | --- | --- | --- |
| Windows 10 x64 (Node 22.20.0, 24.18.0) | PASS (76/76 both) | PASS | PASS (ConPTY) | PASS |
| Alpine Linux 3.23 in WSL, headless (Node 24.24.0, via existing dependencies) | PASS for the then-current 75-test suite; 76th test verified on Windows only | PASS (executable spawn tests in suite) | UNVERIFIED (headless environment) | UNVERIFIED (no X11/Wayland display) |
| macOS | UNVERIFIED | UNVERIFIED | UNVERIFIED | UNVERIFIED |

## Explicitly unverified items

- macOS execution, testing, and `pbcopy` clipboard behavior.
- Linux interactive terminal UI and real X11/Wayland clipboard behavior (only headless WSL automated tests were possible).
- Linux `npm ci`/`npm install` inside the minimal WSL environment; the Linux test run used the repository's installed JavaScript dependencies.
- The 76th automated test (unexpected-error boundary) on Linux; it was executed on Windows with Node 22.20.0 and 24.18.0.
- `npm run test:coverage` was only run on Windows Node 24.18.0.

## Final documentation verification report

| Check | Result | Evidence |
| --- | --- | --- |
| README accuracy | PASS | All 22 required numbered sections are present in order; the `--help` block exactly equals `formatHelp()`; the example output block exactly equals the captured PTY output; documented metadata, dependencies, CLI messages, and feature claims match `package.json`, `src/`, and passing tests. Clean-clone test and install checks passed. |
| Installation instructions | PASS | Fresh GitHub clone of `sillynobu/ApiLab` at `cf26ac2` succeeded; `npm ci` (59 packages), `npm test` 76/76, and clean `git status`; `npm link` and `apilab --version`; `npm install -g .`; `npm install -g github:sillynobu/ApiLab` in an isolated prefix with working `--version`, `--help`, and piped mock run; tarball and local `git+file://` installs also passed. |
| Usage instructions | PASS | Interactive PTY run with six generic URLs and copy action `1` exited 0; piped `npm start`, `node src/index.js`, and `apilab --concurrency 3 --timeout 5000` runs exited 0; menu, EOF, clipboard, timeout, error, and exit-code behavior are covered by tests and manual checks. |
| CLI commands | PASS | `apilab --help`, `apilab --version`, `apilab --bogus`, missing/invalid option values, `npm start`, `node src/index.js`, `npm link`, `npm install -g .`, and `npm install -g github:sillynobu/ApiLab` were executed. Unknown option, positional URL, missing value, and range errors exit 1 with the documented messages. |
| Feature documentation | PASS | The 22-section mapping and feature-to-source-to-test checklist above cover every documented feature with a matching source module and automated or manual evidence. |
| Links | PASS | All 23 internal anchors and 6 local file links resolve. GitHub repository, issues, README, CONTRIBUTING, SECURITY, LICENSE, and checklist links returned HTTP 200 on 2026-12-23. The three `npmjs.com` package links returned HTTP 403 to automated web clients (bot protection), so page rendering was not verified, but the package identities and versions were confirmed through `npm view` (`cli-table3@0.6.5`, `clipboardy@5.3.2`, `picocolors@1.1.1`). |
| Privacy audit | PASS | 35 tracked files scanned; no secrets, credentials, private keys, LAN IPs, or absolute local paths in tracked file contents. `.gitignore` and `git check-ignore` confirmed sensitive/generated paths are ignored; author identity appears intentionally in package/LICENSE and the owner's email is present in public commit metadata; tarball has only 17 allowed files; lockfile uses public registry URLs only; remote is the public GitHub `origin`, pushed, and nothing was published to npm. |
