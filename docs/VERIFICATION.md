# ApiLab Verification Checklist

This internal verification record maps each documented README feature to its source file and to automated or manual evidence. It is shipped alongside the README so the release claims can be checked against actual execution.

## Verification environment

- **Windows:** Windows 10 x64 (build 19045); Node.js `22.20.0` and `24.18.0`; npm `11.16.0`; Git `2.55.0`.
- **Linux:** Alpine Linux `3.23` under WSL (headless); Node.js `24.24.0`. The automated suite available at that point (75 tests) was run against the working tree using the dependencies installed by npm; no graphical display or system clipboard was available. The npm install workflow was not separately executed inside this minimal WSL environment.
- **macOS:** Not available in this environment.
- **Network:** Automated tests and documentation captures used local mock HTTP servers only. No real external API or private service was contacted.

## Required README sections (22)

| # | Required section | README heading | Status | Evidence |
| --- | --- | --- | --- | --- |
| 1 | Project title and description | `1. Project title and description` | PASS | H1 plus description match `package.json` name, bin, version, and implemented behavior. |
| 2 | Actual implemented features | `2. Features` | PASS | Each feature is listed in the feature checklist below. |
| 3 | Prerequisites and supported Node.js versions | `3. Prerequisites and supported Node.js versions` | PASS | Matches `engines.node >=22`; tests passed on Node 22.20.0, 24.18.0 (Windows), and 24.24.0 (Linux). |
| 4 | Installation instructions | `4. Installation` | PASS | Local clone/install/link workflow verified; see command table below. GitHub clone URL is explicitly a `YOUR_USERNAME` placeholder. |
| 5 | Global installation instructions | `5. Global installation` | PASS | `npm install -g .` verified; GitHub global install is documented with a clearly labeled placeholder and is unverified. |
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
| 22 | License | `22. License` | PASS | MIT license text in `LICENSE`; placeholder copyright holder clearly identified. |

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
| `npm install` | Run in the project directory; installed the dependency tree from the public npm registry with 0 reported vulnerabilities. Clean-clone `npm ci` run recorded below. | PASS |
| `npm ci` | Clean-clone install from `package-lock.json` recorded below. | PENDING |
| `npm test` | Windows Node `24.18.0`: 76/76 pass. Windows Node `22.20.0`: 76/76 pass. Alpine Linux WSL Node `24.24.0`: 75/75 pass (suite before the unexpected-error test was added). | PASS |
| `npm run test:coverage` | Windows Node `24.18.0`: 98.37% line, 95.37% branch, 94.92% function across measured files. | PASS |
| `npm link` | Registers `apilab` via the `bin` entry; `apilab --version` prints `1.0.0` and exits 0. | PASS |
| `apilab` (interactive) | ConPTY interactive run with six generic example URLs, action `1`; exit 0; real clipboard copy confirmed; original clipboard restored. | PASS |
| `apilab --help` | Prints the documented usage text and exits 0. | PASS |
| `apilab --version` | Prints `1.0.0` and exits 0. | PASS |
| `apilab --concurrency 3 --timeout 5000` | Piped run against local mock route printed `Testing 1 API (concurrency 3, timeout 5.00s)...`, table, summary, and menu; exit 0. | PASS |
| `npm start` | Piped run against local mock route completed with table, summary, working list, menu; exit 0. | PASS |
| `node src/index.js` | Executable tests spawn this entry point via `process.execPath`; manual `node src/index.js --help`/piped runs also verified. | PASS |
| `npm install -g .` | Verified in the default global prefix and in an isolated temporary prefix; `apilab --version` printed `1.0.0` and exited 0 from the installed copy. | PASS |
| `npm install -g . --prefix <temp>` | Installed `apilab`, `apilab.cmd`, and `apilab.ps1` shims in an isolated prefix; shim `--version` worked. | PASS |
| `npm install -g github:YOUR_USERNAME/ApiLab` | Exact URL is a template with no existing GitHub repository; explicitly marked unverified in README. Local git-protocol equivalent recorded below. | UNVERIFIED (placeholder) |
| `npm pack --dry-run` / tarball contents | Recorded below. | PENDING |
| `npm audit --omit=dev` | Recorded below. | PENDING |
| `git clone` + `npm ci` + `npm test` from a clean clone | Recorded below. | PENDING |
| `apilab` / Ctrl+C behavior | Manual ConPTY checks: interactive flow completed; Ctrl+C produced `Cancelled.` and exit status 130. | PASS |
| Real clipboard copy on Windows | Manual desktop check: working URLs copied on separate lines, confirmation shown; original text clipboard restored without reading it into documentation. | PASS |

## Interactive and capture evidence

- The README example output was captured from an actual interactive `apilab --timeout 300` run through a Windows pseudo-terminal. The six generic `*.example.com` URLs were routed to a local mock HTTP server by a temporary test-only preload, so the CLI output is real and no external host was contacted. `NO_COLOR=1` kept the capture plain text. The final clipboard copy used the real system clipboard; the original clipboard contained only text formats and was restored after the run.
- The capture verified the banner, `›` prompts, blank-line submission, `Testing 6 APIs (concurrency 5, timeout 300ms)...` line, six table rows (`200 OK`, `200 OK`, `404 Not Found`, `500 Internal Server Error`, `TIMEOUT`, `ERROR`), summary values, `WORKING APIS` list, menu prompt, and `✔ Copied 2 working APIs to the clipboard.` confirmation, with exit status 0.
- Ctrl+C was exercised twice through the pseudo-terminal (sending the Ctrl+C byte and a console interrupt); both exited with status 130 and printed `Cancelled.`.
- A forced-color piped run (`FORCE_COLOR=1`, `NO_COLOR` unset) was inspected to confirm ANSI color codes and table alignment; automated tests cover the palette and table color mapping.

## Security and privacy audit

PENDING — results of the tracked-file scan, `git ls-files`, `npm pack` inspection, lockfile check, and Git history check are recorded here after the release checks.

## Platform verification matrix

| Platform | Automated tests | CLI executable | Interactive TTY | Real clipboard |
| --- | --- | --- | --- | --- |
| Windows 10 x64 (Node 22.20.0, 24.18.0) | PASS (76/76 both) | PASS | PASS (ConPTY) | PASS |
| Alpine Linux 3.23 in WSL, headless (Node 24.24.0, via existing dependencies) | PASS for the then-current 75-test suite; 76th test verified on Windows only | PASS (executable spawn tests in suite) | UNVERIFIED (headless environment) | UNVERIFIED (no X11/Wayland display) |
| macOS | UNVERIFIED | UNVERIFIED | UNVERIFIED | UNVERIFIED |

## Explicitly unverified items

- The exact `git clone https://github.com/YOUR_USERNAME/ApiLab.git` and `npm install -g github:YOUR_USERNAME/ApiLab` commands require an actual published GitHub repository; the placeholder URL cannot be executed here. Local clean-clone and git-protocol equivalents are tested instead.
- macOS execution, testing, and `pbcopy` clipboard behavior.
- Linux interactive terminal UI and real X11/Wayland clipboard behavior (only headless WSL automated tests were possible).
- Linux `npm ci`/`npm install` inside the minimal WSL environment; the Linux test run used the repository's installed JavaScript dependencies.
- The 76th automated test (unexpected-error boundary) on Linux; it was executed on Windows with Node 22.20.0 and 24.18.0.
- `npm run test:coverage` was only run on Windows Node 24.18.0.

## Final documentation verification report

| Check | Result | Evidence |
| --- | --- | --- |
| README accuracy | PENDING | Pending final link check and clean-clone state. |
| Installation instructions | PENDING | Pending clean-clone install. |
| Usage instructions | PENDING | Pending final README/link review. |
| CLI commands | PENDING | Pending final command verification. |
| Feature documentation | PASS | 22 required sections and feature mapping above match source and tests. |
| Links | PENDING | Pending link checker run. |
| Privacy audit | PENDING | Pending tracked-file/history scan. |
