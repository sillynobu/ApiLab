# ApiLab

ApiLab is an interactive command-line tool for testing the HTTP APIs you explicitly enter. It sends one `GET` request per unique URL with the Node.js native Fetch API, prints the status, response time, and URL in a color-coded table, summarizes the run, and can copy the URLs that returned a `2xx` response to the system clipboard.

ApiLab is intentionally narrow: it only tests URLs you type or paste, it does not discover endpoints, guess credentials, or authenticate, and it does not collect telemetry or make background requests.

## Contents

1. [Project title and description](#1-project-title-and-description)
2. [Features](#2-features)
3. [Prerequisites and supported Node.js versions](#3-prerequisites-and-supported-nodejs-versions)
4. [Installation](#4-installation)
5. [Global installation](#5-global-installation)
6. [Launch commands](#6-launch-commands)
7. [Usage](#7-usage)
8. [Entering API URLs step by step](#8-entering-api-urls-step-by-step)
9. [Finishing input with an empty line](#9-finishing-input-with-an-empty-line)
10. [How API testing works](#10-how-api-testing-works)
11. [Status reference](#11-status-reference)
12. [Results table](#12-results-table)
13. [Summary](#13-summary)
14. [Copying working APIs](#14-copying-working-apis)
15. [Error handling and troubleshooting](#15-error-handling-and-troubleshooting)
16. [Supported operating systems](#16-supported-operating-systems)
17. [Project structure](#17-project-structure)
18. [Dependencies](#18-dependencies)
19. [Testing](#19-testing)
20. [Contribution guidelines](#20-contribution-guidelines)
21. [Security and privacy policy](#21-security-and-privacy-policy)
22. [License](#22-license)

## 1. Project title and description

**ApiLab** is a small, dependency-light Node.js CLI for checking whether a list of HTTP APIs responds and how long they take. It is designed for developers who want a quick, readable check from the terminal without configuring a test suite, an account, or a hosted service.

The package name is `apilab`, the installed command is `apilab`, and the current version is `1.0.0` (see [package.json](package.json)).

> **Repository placeholders:** This source tree uses `YOUR_USERNAME` and `YOUR NAME` as placeholders in `package.json` and `LICENSE`. Replace them with your own details before publishing. The commands that contain `YOUR_USERNAME` only work after the repository exists at that GitHub path.

## 2. Features

- Interactive, line-based terminal interface with an ApiLab welcome banner and clear prompts.
- Accepts multiple API URLs, one per line; an empty line submits the input.
- Trims surrounding whitespace, validates URLs, accepts only `http://` and `https://`, rejects URLs with embedded credentials, normalizes URLs, and ignores duplicates.
- Never starts testing when there is no valid input, and reports skipped-line counts without echoing rejected URLs.
- Sends a `GET` request to each unique supplied URL using the Node.js native Fetch API.
- Follows redirects and reports the final response.
- Records HTTP status code and reason phrase, measures response time to the start of the response, and cancels the response body instead of downloading it.
- Detects per-request timeouts and handles connection or network failures individually without stopping other tests.
- Uses a bounded worker pool with configurable concurrency (`--concurrency`) and timeout (`--timeout`).
- Prints a table with `STATUS`, `RESPONSE TIME`, and `API URL` columns:
  - green for `2xx` responses;
  - yellow for final `3xx` and `4xx` responses;
  - red for `5xx` responses, `TIMEOUT`, and `ERROR`.
- Prints a summary with total APIs tested, successful APIs, failed APIs, average response time, and total testing duration.
- Lists all URLs that returned `2xx` responses under `WORKING APIS`.
- Offers an interactive `[ Copy All Working APIs ]` action that copies one URL per line to the system clipboard, confirms success, and reports clipboard failures with platform-specific guidance.
- Includes `--help` and `--version` flags, plain output for piped streams, and `NO_COLOR` / `FORCE_COLOR` / `TERM=dumb` color controls.
- Stops cleanly on `Ctrl+C` and uses documented exit codes.
- Reports unexpected errors with a generic message, never a stack trace or raw URL-bearing error object.
- Ships with automated tests that use only local mock HTTP servers and an injected clipboard writer.

## 3. Prerequisites and supported Node.js versions

- **Node.js 22 or newer.** `package.json` declares `"engines": { "node": ">=22" }`. The test suite was executed on Node.js `22.20.0` and `24.18.0` on Windows (all 76 tests passed) and on Node.js `24.24.0` on Alpine Linux in WSL (the then-current 75-test suite passed; one subsequent executable error-handling test was verified on Windows).
- **npm** (included with Node.js) for installing dependencies and registering the command. Verified with npm `11.16.0`.
- An interactive terminal is recommended for the colored interface, line prompts, and copy menu. Colors are disabled automatically when output is piped. Piped standard input is accepted for non-interactive runs.
- Clipboard copying needs access to the operating system clipboard. See [Copying working APIs](#14-copying-working-apis) and [Supported operating systems](#16-supported-operating-systems).

## 4. Installation

The repository URL below uses the `YOUR_USERNAME` placeholder. It works once you have created the GitHub repository at that path, or when you substitute the URL of your fork or clone. The local clone, install, and test workflow was verified from a clean clone during release checks; see [docs/VERIFICATION.md](docs/VERIFICATION.md).

```sh
git clone https://github.com/YOUR_USERNAME/ApiLab.git
cd ApiLab
npm install
```

For a reproducible install from the lockfile:

```sh
npm ci
```

To install dependencies and register the `apilab` command for local development:

```sh
npm link
apilab
```

`npm link` uses the `bin` entry in [package.json](package.json):

```json
"bin": {
  "apilab": "src/index.js"
}
```

If you do not want to register a global command, run ApiLab from the repository with either of these commands:

```sh
npm start
```

```sh
node src/index.js
```

`npm install` by itself installs dependencies locally; it does not make `apilab` available on your `PATH`. Use `npm link`, a global install, `npm start`, or `node src/index.js`.

## 5. Global installation

Once the repository is published, install the package globally from GitHub:

```sh
npm install -g github:YOUR_USERNAME/ApiLab
```

Replace `YOUR_USERNAME` with the GitHub account or organization that owns the repository. The exact `github:YOUR_USERNAME/ApiLab` URL is a template and cannot be executed until the repository is published under that name. GitHub-hosted installation uses the same `bin` configuration as the other install methods.

You can also install globally from a local clone or extracted release:

```sh
cd ApiLab
npm install -g .
```

After a global install, run `apilab` from any directory. The global command workflow was verified on Windows with `npm link` and `npm install -g .`; the exact GitHub template URL was not executed because no remote repository exists in this workspace.

## 6. Launch commands

| Command | Purpose |
| --- | --- |
| `apilab` | Launch the interactive application after `npm link` or a global install. |
| `apilab --help` | Print usage and exit. |
| `apilab --version` | Print the installed version and exit. |
| `apilab --concurrency 3 --timeout 5000` | Launch with a concurrency limit of 3 and a 5000 ms per-request timeout. |
| `npm start` | Launch from the repository without linking or installing globally. |
| `node src/index.js` | Launch the entry point directly from the repository. |

All options are optional. The complete option reference is in [Usage](#7-usage).

## 7. Usage

```text
Usage: apilab [options]

ApiLab - Interactive API testing from your terminal.

Options:
  -h, --help             Show this help and exit
  -v, --version          Show the version and exit
      --concurrency <n>  Maximum simultaneous requests (1-20, default: 5)
      --timeout <ms>     Per-request timeout in milliseconds (100-60000, default: 10000)

Examples:
  apilab
  apilab --concurrency 3 --timeout 5000
```

The help text above matches the output of `apilab --help`. Options may be passed as `--option value` or `--option=value`. URLs are entered inside ApiLab on standard input; positional URLs on the command line are rejected with a usage error and are not echoed.

| Option | Default | Accepted values | Behavior |
| --- | --- | --- | --- |
| `-h`, `--help` | — | flag | Prints help and exits with code `0`. |
| `-v`, `--version` | — | flag | Prints the package version and exits with code `0`. |
| `--concurrency <n>` | `5` | Whole number `1` through `20` | Maximum number of requests in flight at once. |
| `--timeout <ms>` | `10000` | Whole number `100` through `60000` | Per-request timeout in milliseconds. |

Unknown options, missing option values, positional arguments, and out-of-range or non-integer option values print an `Error:` line to standard error and exit with code `1`. No stack trace or raw argument value is printed.

### Interactive flow

1. ApiLab prints the welcome banner and instructions.
2. Enter one URL per line at the `›` prompt; press `Enter` after each URL.
3. Enter an empty line to submit the input and start testing automatically.
4. ApiLab prints the results table, the summary, and the `WORKING APIS` list.
5. If there are working APIs, choose `1` (or press `Enter`) to copy them, or `2` to exit.

### Example terminal output

The following is a real capture of an interactive run of `apilab --timeout 300`. The generic `*.example.com` hostnames were routed to a local mock HTTP server by a test-only harness, so no external request was made. The clipboard write in the last line was a real copy to the system clipboard, and the original clipboard text was restored afterwards. `NO_COLOR=1` was set for this capture so the output appears as plain text below; in a color terminal the status cells are green, yellow, or red as described in [Results table](#12-results-table). Response times and total duration vary by run.

```text
┌──────────────────────────────────────────────┐
│  ApiLab                                      │
│  Interactive API testing in your terminal    │
└──────────────────────────────────────────────┘

Paste API URLs, one per line.
Press Enter to move to a new line. Submit by entering an empty line.

› http://api.example.com/users
› http://api.example.com/redirect
› http://api.example.com/posts
› http://api.example.com/products
› http://api.example.com/slow
› http://down.example.com/health
› 
Testing 6 APIs (concurrency 5, timeout 300ms)...

┌───────────────────────────┬───────────────┬─────────────────────────────────┐
│ STATUS                    │ RESPONSE TIME │ API URL                         │
├───────────────────────────┼───────────────┼─────────────────────────────────┤
│ 200 OK                    │          89ms │ http://api.example.com/users    │
│ 200 OK                    │          71ms │ http://api.example.com/redirect │
│ 404 Not Found             │          57ms │ http://api.example.com/posts    │
│ 500 Internal Server Error │          56ms │ http://api.example.com/products │
│ TIMEOUT                   │             - │ http://api.example.com/slow     │
│ ERROR                     │             - │ http://down.example.com/health  │
└───────────────────────────┴───────────────┴─────────────────────────────────┘

Summary
  Total APIs tested       6
  Successful APIs         2
  Failed APIs             4
  Average response time   68ms
  Total testing duration  358ms

WORKING APIS
  1. http://api.example.com/users
  2. http://api.example.com/redirect

What would you like to do?
  1. [ Copy All Working APIs ]
  2. Exit
Select an option [1]: 1
✔ Copied 2 working APIs to the clipboard.
```

In the captured run, the redirect URL was listed under `WORKING APIS` because its followed request finished with `200 OK`. The `/slow` URL timed out and `down.example.com` produced a network failure, so both show `-` for response time.

### Exit codes

| Code | Meaning |
| --- | --- |
| `0` | The run completed normally, including when some or all tested APIs failed. Also used for `--help`, `--version`, and exiting from the copy menu. |
| `1` | Usage error, no valid URLs supplied, clipboard copy failure, or an unexpected internal error. |
| `130` | Interrupted with `Ctrl+C`. ApiLab prints `Cancelled.` and exits. |

If standard input reaches end-of-file while URLs are being entered, the lines entered so far are submitted. If end-of-file is reached at the copy menu, ApiLab exits without copying.

### Color control

Colors are enabled when standard output is an interactive terminal, unless color is disabled. They are disabled for piped output.

- `NO_COLOR` (set to any value, including an empty value) disables colors and takes precedence over `FORCE_COLOR`.
- `FORCE_COLOR` set to any value other than `0` enables colors even when output is not a terminal; `FORCE_COLOR=0` disables them.
- `TERM=dumb` disables colors.

## 8. Entering API URLs step by step

1. Start ApiLab with `apilab` (or `npm start` from the repository).
2. At the `›` prompt, type or paste one URL. For example, using the reserved documentation domain:

   ```text
   https://api.example.com/users
   ```

3. Press `Enter`. ApiLab moves to a new `›` prompt.
4. Repeat for each API you want to test, one URL per line. For example:

   ```text
   https://api.example.com/users
   https://api.example.com/posts
   https://api.example.com/products
   ```

5. Press `Enter` on an empty line to submit. Testing starts automatically; you do not need to type a command such as "start" or "done".

While entering URLs, ApiLab applies these rules:

- **Whitespace:** leading and trailing whitespace is trimmed. A URL containing internal whitespace is treated as malformed.
- **Supported schemes:** only `http://` and `https://` are accepted. Schemes such as `ftp://`, `ws://`, `wss://`, `file://`, `javascript:`, `data:`, and `mailto:` are rejected as unsupported.
- **Embedded credentials:** URLs containing a username or password in the authority (for example `https://user:password@api.example.com/`) are rejected. The rejected URL is not echoed.
- **Malformed input:** lines that cannot be parsed as a URL, or that have no hostname, are rejected as malformed.
- **Normalization:** accepted URLs are normalized with the standard URL parser: the scheme and host are lowercased, default ports are removed, an origin gets a trailing `/`, and fragments (`#...`) are removed because fragments are not sent in HTTP requests.
- **Duplicates:** after normalization, any URL already seen in the current run is ignored. Input order is preserved for the remaining URLs.
- **Notices:** ApiLab prints counts of skipped invalid lines by reason and the number of duplicate URLs ignored. It does not print the text of invalid lines, unsupported URLs, or URLs containing credentials.
- **No valid input:** if every line is blank or invalid, ApiLab prints `✖ No valid API URLs were provided. Nothing was tested.` and exits with code `1`. No requests are sent.

Only the URLs you enter are requested. ApiLab does not add URLs, scan ports or paths, read URLs from environment variables or files, or keep a history of entered URLs.

## 9. Finishing input with an empty line

Pressing `Enter` on a line that is empty or contains only spaces or tabs submits the input. This blank line is not treated as an invalid URL. Once submitted, ApiLab prints a line such as:

```text
Testing 3 APIs (concurrency 5, timeout 10.00s)...
```

and starts testing. The timeout is shown in milliseconds below 1000 ms and in seconds with two decimals at 1000 ms or above; `10000` ms therefore appears as `10.00s`. The API count is singular when one API is tested (`Testing 1 API ...`).

## 10. How API testing works

1. **Collect and validate input.** Lines are validated, normalized, and de-duplicated as described in [Entering API URLs step by step](#8-entering-api-urls-step-by-step). Blank lines are skipped. Any skip notices are printed before testing begins.
2. **Schedule requests.** ApiLab runs a worker pool with at most `--concurrency` requests in flight (default `5`, range `1`–`20`). Workers pull URLs in input order. Results are stored by input position, so the table always follows the submitted order even if later requests finish first.
3. **Send the request.** Each URL receives one `GET` request through the Node.js native Fetch API with:
   - `redirect: 'follow'`, so HTTP redirects are followed using Fetch's standard redirect handling;
   - `Accept: */*`;
   - `User-Agent: ApiLab/1.0.0`;
   - no authorization header, cookies, request body, or custom headers.

   If a user-supplied server redirects to another URL, Fetch follows that redirect as part of the same request. ApiLab does not discover additional URLs or send requests to any URL that was not part of a submitted request or its redirects.
4. **Measure the response.** Response time is the elapsed time from just before Fetch is called until the response headers are received, rounded to the nearest whole millisecond. As soon as the response is received, ApiLab cancels the response body so that large or endless response bodies are not downloaded. The measured time therefore reflects time to response headers, not full body transfer.
5. **Apply the timeout.** Each request has its own timeout (default `10000` ms, range `100`–`60000` ms). A timer aborts the request with an `AbortController`. If the fetch fails because that timeout fired, the result is `TIMEOUT`. Timeouts are independent; one timeout does not cancel other requests.
6. **Handle failures locally.** Each URL's test function resolves to either an HTTP result, a timeout result, or a network-error result and does not reject for request failures. A failure on one URL therefore does not stop the worker pool or the other tests. There are no automatic retries.
7. **Compute and display results.** After all workers finish, ApiLab calculates total duration, summary values, and the working API list, then prints the table, summary, and working APIs.

ApiLab does not support other HTTP methods, request bodies, custom headers, authentication, retries, response-body inspection, or scheduled monitoring. It is a one-shot GET checker for explicitly supplied URLs.

## 11. Status reference

The `STATUS` column shows one of the following:

| Display | Color | Meaning |
| --- | --- | --- |
| `2xx` status, for example `200 OK` or `204 No Content` | Green | An HTTP response with a status code from `200` through `299` was received. This is a **successful** API and is included in `WORKING APIS`. |
| `3xx` status, for example `304 Not Modified` | Yellow | The final response after redirect handling has a status code from `300` through `399`. It is a failure for summary purposes and is not working. Standard redirects with a `Location` header (such as `301`, `302`, `303`, `307`, and `308`) are normally followed automatically, so the final response is shown instead; `304` or a redirect response without a usable location can remain visible as a final `3xx`. |
| `4xx` status, for example `404 Not Found` or `418 I'm a Teapot` | Yellow | The final HTTP response has a status code from `400` through `499`. It is a failure and is not included in `WORKING APIS`. |
| `5xx` status, for example `500 Internal Server Error` | Red | The final HTTP response has a status code from `500` through `599`. It is a failure and is not included in `WORKING APIS`. |
| `TIMEOUT` | Red | No HTTP response was received before the per-request timeout expired. The request was aborted, and the response time is shown as `-`. |
| `ERROR` | Red | The request failed without an HTTP response: for example a refused connection, DNS failure, TLS failure, too many redirects or a redirect loop, or another Fetch/network failure. The response time is shown as `-`. |

Additional details:

- For HTTP responses, the label is the numeric status followed by the server's reason phrase when one is provided (for example `200 OK`). If the reason phrase is empty, only the number is shown (for example `204`).
- Remote reason phrases are sanitized before display: control characters and bidirectional formatting characters are replaced with spaces, whitespace is collapsed, and the text is limited to 80 characters. A server cannot inject terminal escape sequences through its reason phrase.
- If an HTTP status outside the ranges above were ever the final response (for example a `1xx` response), it is treated as a failure and colored red.
- Connection failures are displayed as `ERROR`, not as a numeric status.

## 12. Results table

After testing, ApiLab prints a bordered table with exactly these columns, in this order:

```text
STATUS | RESPONSE TIME | API URL
```

- **STATUS** — the label described in [Status reference](#11-status-reference).
- **RESPONSE TIME** — whole milliseconds (for example `120ms`), right-aligned. `TIMEOUT` and `ERROR` rows show `-`.
- **API URL** — the normalized URL that was tested. URLs are not colored, so table text can be selected and copied cleanly.

Rows appear in the same order as the de-duplicated input. The table has one header separator and no separator lines between data rows. URL text is sanitized for terminal control characters before rendering.

With colors enabled, only the `STATUS` text is colored: green for `2xx`, yellow for final `3xx` and `4xx`, and red for `5xx`, `TIMEOUT`, and `ERROR`. When output is piped or colors are disabled, the table contains no ANSI escape codes.

## 13. Summary

Immediately after the table, ApiLab prints:

```text
Summary
  Total APIs tested       6
  Successful APIs         2
  Failed APIs             4
  Average response time   68ms
  Total testing duration  358ms
```

| Row | Calculation |
| --- | --- |
| `Total APIs tested` | Number of de-duplicated valid URLs tested. |
| `Successful APIs` | Number of results with an HTTP status from `200` through `299`. |
| `Failed APIs` | `Total APIs tested` minus `Successful APIs`. This includes final `3xx`, `4xx`, and `5xx` responses, `TIMEOUT`, and `ERROR`. |
| `Average response time` | Arithmetic mean of the measured response times for all HTTP responses, including non-2xx HTTP responses, rounded to the nearest millisecond. `TIMEOUT` and `ERROR` results are excluded. If no HTTP response was received, this row shows `-`. |
| `Total testing duration` | Elapsed wall-clock time from the start of the batch until all workers finished, rounded to the nearest millisecond. Displayed in milliseconds below 1000 ms and in seconds with two decimals at 1000 ms or above. |

In the example above, the four HTTP responses took 89 ms, 71 ms, 57 ms, and 56 ms, giving an average of 68.25 ms, rounded to `68ms`. The `TIMEOUT` and `ERROR` rows did not contribute to the average.

If no API returned a `2xx` response, ApiLab prints the summary, then under `WORKING APIS` prints `No working APIs found (no 2xx responses).`, skips the copy menu, and exits with code `0`.

## 14. Copying working APIs

After the summary, ApiLab prints `WORKING APIS` followed by a numbered list of every URL whose test ended with a `2xx` HTTP response. The list is in de-duplicated input order.

- The listed URL is the normalized URL you entered, not the final URL after a redirect. In the [example output](#example-terminal-output), `http://api.example.com/redirect` is listed because its followed request ended with `200 OK`.
- Non-2xx responses, `TIMEOUT`, and `ERROR` results are never listed or copied.
- If no URL returned `2xx`, the menu is not shown and ApiLab exits with code `0`.

When at least one working API exists, ApiLab displays:

```text
WORKING APIS
  1. http://api.example.com/users
  2. http://api.example.com/redirect

What would you like to do?
  1. [ Copy All Working APIs ]
  2. Exit
Select an option [1]: 
```

At the menu:

- Press `Enter` or type `1` to copy all working APIs.
- Type `2` to exit without copying.
- Any other input prints `Please enter 1 or 2.` and shows the prompt again.
- End-of-file exits without copying.

When copying succeeds, the clipboard receives every working URL on its own line, separated by newline characters (no numbering and no trailing newline). ApiLab confirms with a message such as:

```text
✔ Copied 2 working APIs to the clipboard.
```

For one URL, the message is `✔ Copied 1 working API to the clipboard.`

If the clipboard cannot be written, ApiLab prints a platform-specific message instead of the raw operating-system error, keeps the working list visible so it can be copied manually, and exits with code `1`:

- **Windows:** `Could not copy to the clipboard. Make sure ApiLab is running in an interactive Windows desktop session.`
- **macOS:** `Could not copy to the clipboard. Make sure pbcopy is available in this session.`
- **Linux:** `Could not copy to the clipboard. A graphical display session is required (X11, or Wayland with wl-clipboard installed).`
- **Other platforms:** `Could not copy to the clipboard on this platform.`

Clipboard access is provided by the `clipboardy` package. On Windows it uses PowerShell `Set-Clipboard` with a bundled fallback binary if PowerShell is unavailable. On macOS it uses `pbcopy`. On Linux it uses `xsel` on X11 (with a bundled fallback) and `wl-copy` on Wayland, so `wl-clipboard` must be installed for Wayland sessions. Headless sessions, SSH sessions without a display, and containers without clipboard access cannot copy.

## 15. Error handling and troubleshooting

| Symptom | Cause and resolution |
| --- | --- |
| `✖ No valid API URLs were provided. Nothing was tested.` | The input was empty, blank, or contained only invalid lines. Nothing was sent. Enter at least one valid `http://` or `https://` URL and finish with an empty line. |
| `! Skipped N invalid lines: ...` | One or more lines were malformed, used an unsupported scheme, or contained embedded credentials. Valid lines are still tested; rejected lines are not echoed. If you intended to test a URL, check its scheme and remove any `user:password@` portion. |
| `! Ignored N duplicate URLs.` | The same normalized URL appeared more than once. Only the first occurrence is tested. |
| `Error: Unknown option. Run "apilab --help" for usage.` | An unsupported flag was given. Only the flags listed in [Usage](#7-usage) exist. |
| `Error: URLs are entered inside ApiLab, not as command-line arguments. Run "apilab --help" for usage.` | A positional argument was supplied. Start `apilab` without URL arguments and enter URLs at the prompt. |
| `Error: An option is missing its value. Run "apilab --help" for usage.` | An option such as `--timeout` or `--concurrency` was given without a following value. |
| `Error: Invalid value for --concurrency. Expected a whole number from 1 to 20.` or `Error: Invalid value for --timeout. Expected a whole number from 100 to 60000.` | The option value was not a whole number in the allowed range. |
| `TIMEOUT` in the table | The request did not receive response headers before the timeout. Increase `--timeout` (up to `60000`) if the endpoint is legitimately slow, or check the endpoint and network. Timeouts are per request. |
| `ERROR` in the table | The request failed before an HTTP response was received. Check the URL, DNS, connectivity, and TLS configuration. Redirect loops or too many redirects also appear as `ERROR`. |
| `Could not copy to the clipboard...` | The system clipboard is unavailable. On Linux ensure a graphical display (X11, or Wayland with `wl-clipboard` installed); on Windows run in an interactive desktop session; on macOS ensure `pbcopy` is available. The working list remains on screen and the process exits with code `1`. |
| Colors do not appear | Colors are disabled for piped output or when `NO_COLOR` is set or `TERM=dumb`. Run in an interactive terminal, or use `FORCE_COLOR=1` unless `NO_COLOR` is set. |
| `apilab` is not recognized | Run `npm link` (or install globally) from the repository, and make sure the npm global bin directory is on your `PATH`. As an alternative, run `npm start` from the repository. |
| The program stops after `Ctrl+C` | `Ctrl+C` cancels the run, prints `Cancelled.`, and exits with code `130`. |
| `ApiLab encountered an unexpected error and could not complete.` | An unexpected internal error occurred. Details are intentionally not printed because raw errors could contain entered URLs. Re-run with a valid input; if the problem persists, report it using the process in [SECURITY.md](SECURITY.md) for security issues or the repository issue tracker for non-security bugs. |

The exact clipboard failure message depends on the platform; see [Copying working APIs](#14-copying-working-apis).

## 16. Supported operating systems

ApiLab is written with Node.js built-ins and the cross-platform `clipboardy` dependency, and is intended for Windows, Linux, and macOS. Platform verification for this release is reported honestly below.

| Operating system | Verification status | Notes |
| --- | --- | --- |
| **Windows** (tested on Windows 10 x64, build 19045) | **Verified** | Automated tests pass on Node.js `22.20.0` and `24.18.0`; `npm install`, `npm ci`, `npm link`, `npm install -g .`, the `apilab` command, interactive prompts, ANSI color output, `Ctrl+C`, and a real clipboard copy (with restoration) were exercised on Windows. |
| **Linux** | **Partially verified** | The automated suite available at the time (75 tests, including executable spawn and piped CLI tests) passed under Alpine Linux 3.23 in WSL with Node.js `24.24.0`. That environment was headless, and the later unexpected-error test was verified on Windows only, so the interactive terminal UI and real Linux clipboard behavior remain unverified. Clipboard copy requires X11 or Wayland with `wl-clipboard`. |
| **macOS** | **Not runtime-verified in this environment** | The implementation uses only Node.js built-ins and `clipboardy`'s macOS `pbcopy` support; execution and real clipboard behavior were not tested on macOS here. |

The failure paths for clipboard errors on Windows, macOS, and Linux are covered by unit tests and by an in-process CLI test using the Linux message. Tests also run the executable through `process.execPath`, which exercises the same entry point on any platform. See [docs/VERIFICATION.md](docs/VERIFICATION.md) for the complete verification record.

## 17. Project structure

```text
ApiLab/
├── src/
│   ├── index.js          # Executable entry point, SIGINT handling, top-level error boundary
│   ├── cli.js            # Interactive flow, banner, notices, summary and menu rendering
│   ├── api-tester.js     # Native Fetch GET testing, timeouts, network errors, worker pool
│   ├── results.js        # Success classification, status tones/labels, working APIs, summary math
│   ├── table.js          # cli-table3 table rendering and duration formatting
│   ├── clipboard.js      # clipboardy adapter, payload validation, safe clipboard errors
│   ├── options.js        # CLI argument parsing, validation, help text
│   ├── url-input.js      # URL validation, normalization, rejection reasons, de-duplication
│   ├── colors.js         # Color enablement policy and picocolors palette
│   ├── sanitize.js       # Terminal output sanitization for URLs and remote status text
│   └── constants.js      # App name, version, limits, user agent, exit codes
├── tests/
│   ├── helpers/
│   │   ├── run-cli.js    # In-process and executable CLI test runners
│   │   └── test-server.js# Local 127.0.0.1 mock HTTP server routes
│   ├── api-tester.test.js
│   ├── cli-format.test.js
│   ├── cli.test.js
│   ├── clipboard.test.js
│   ├── colors.test.js
│   ├── executable.test.js
│   ├── options.test.js
│   ├── results.test.js
│   ├── sanitize.test.js
│   ├── table.test.js
│   └── url-input.test.js
├── docs/
│   └── VERIFICATION.md   # Internal verification checklist and release evidence
├── .editorconfig
├── .gitattributes
├── .gitignore
├── .npmignore
├── CONTRIBUTING.md
├── LICENSE
├── README.md
├── SECURITY.md
├── package.json
└── package-lock.json
```

`node_modules/` is created by `npm install` or `npm ci` and is intentionally ignored by Git and excluded from the npm package.

## 18. Dependencies

Runtime dependencies are declared in [package.json](package.json) and locked in [package-lock.json](package-lock.json):

| Dependency | Declared range | Purpose |
| --- | --- | --- |
| [`cli-table3`](https://www.npmjs.com/package/cli-table3) | `^0.6.5` | Renders the bordered `STATUS`, `RESPONSE TIME`, and `API URL` table. |
| [`clipboardy`](https://www.npmjs.com/package/clipboardy) | `^5.3.2` | Writes the working API list to the Windows, macOS, or Linux system clipboard and supplies platform fallbacks. |
| [`picocolors`](https://www.npmjs.com/package/picocolors) | `^1.1.1` | Produces ANSI color and bold formatting when color is enabled. |

There are no development-only npm dependencies; tests use `node:test` and local mock servers. Node.js built-ins used by the application include `node:readline` for the line interface, `node:util` (`parseArgs`) for option parsing, `node:fs` for reading the package version, global `fetch`/`AbortController` for HTTP, and `performance.now()` for timing. Tests additionally use `node:http`, `node:net`, `node:child_process`, `node:stream`, and `node:url`.

The external npm package links above are references for the dependencies; ApiLab itself does not contact npm or those sites at runtime.

## 19. Testing

From the repository root, after `npm install` or `npm ci`:

```sh
npm test
```

This runs the Node.js test runner over `tests/*.test.js`:

```json
"test": "node --test \"tests/*.test.js\""
```

For coverage:

```sh
npm run test:coverage
```

This runs the same tests with Node's experimental test coverage reporter.

The suite uses only local resources:

- HTTP tests start a local server on `127.0.0.1` with an OS-assigned port and deterministic routes for `2xx`, `4xx`, `5xx`, redirects, redirect loops, slow responses, and concurrency tracking.
- CLI orchestration tests call the exported `runCli` function with captured streams, an injected fake clipboard writer, and local mock responses.
- Executable tests spawn `src/index.js` with `process.execPath` and pipe input through standard input.
- No test contacts a real external API, requires credentials, or writes to the real system clipboard.

At the time of this release, `npm test` passed all **76 tests** with 0 failures on Windows 10 using Node.js `24.18.0` and Node.js `22.20.0`. Earlier in the same test cycle, the then-current **75 tests** passed with 0 failures on Alpine Linux 3.23 in WSL using Node.js `24.24.0`. On Windows with Node.js `24.18.0`, `npm run test:coverage` reported **98.37% line**, **95.37% branch**, and **94.92% function** coverage across the measured files; the remaining uncovered `src/index.js` lines are the process-level `SIGINT` handler, which was additionally verified through interactive checks. Re-run the commands in your environment to confirm current results.

The tests cover:

- valid, invalid, unsupported-scheme, credential-bearing, duplicate, and blank URL input;
- `2xx`, `4xx`, and `5xx` HTTP responses, reason phrases, and body cancellation;
- redirects, redirect chains, and redirect loops;
- connection failures, timeouts, and isolation of mixed successes and failures;
- bounded concurrency and result ordering;
- summary calculations and average exclusion of `TIMEOUT`/`ERROR`;
- table columns, formatting, colors, and terminal sanitization;
- clipboard payload formatting, injected clipboard writes, and clipboard failure handling;
- `--help`, `--version`, invalid options, and executable runs;
- color environment variables and the interactive status/menu flow through `runCli`.

See [docs/VERIFICATION.md](docs/VERIFICATION.md) for the feature-to-source-to-test checklist and the manual/interactive checks.

## 20. Contribution guidelines

Contributions are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) for the full workflow. In short:

1. Fork the repository on GitHub.
2. Clone your fork, replacing `YOUR_USERNAME` with your GitHub username:

   ```sh
   git clone https://github.com/YOUR_USERNAME/ApiLab.git
   cd ApiLab
   ```

3. Install dependencies from the lockfile:

   ```sh
   npm ci
   ```

4. Create a topic branch, make your change, and add or update tests.
5. Run the tests and, when relevant, the CLI:

   ```sh
   npm test
   npm run test:coverage
   npm link
   apilab
   ```

6. Commit your change, push the branch to your fork, and open a pull request describing the change, the tests run, and any documentation updates.

Keep contributions focused on the project's scope: explicit-URL GET testing, clear terminal output, safe clipboard behavior, and a small dependency footprint. Do not add telemetry, background requests, endpoint scanning, credential guessing, or undocumented flags. Report security issues privately as described in [SECURITY.md](SECURITY.md), not in a public pull request or issue.

## 21. Security and privacy policy

Full reporting instructions and scope are in [SECURITY.md](SECURITY.md).

### What ApiLab does to protect users

- **No telemetry or analytics.** ApiLab does not track usage, collect system information, or send data to any analytics service.
- **No background requests.** Requests are sent only to the normalized URLs you explicitly enter (and any redirects followed by Fetch from those URLs), once per run. No discovery, crawling, port scanning, or credential guessing is implemented.
- **No credential use.** ApiLab sends no `Authorization` header, cookies, or request body, and rejects URLs that contain embedded usernames or passwords.
- **No persistence.** Entered URLs, results, and clipboard contents are kept in memory for the current run only. ApiLab does not write logs, history files, or caches containing them.
- **Safe error messages.** Invalid URLs and invalid CLI arguments are not echoed. Unexpected errors print only a generic message without stack traces or raw error objects. Clipboard errors hide the underlying operating-system error while keeping its cause internally for callers.
- **Terminal output sanitization.** Remote HTTP reason phrases and displayed URLs are stripped of terminal control characters and bidirectional overrides; reason phrases are capped at 80 characters. This prevents a remote server from injecting terminal escape sequences through its status text.
- **Clipboard safeguards.** The clipboard payload is built only from `2xx` URLs, refuses empty data or strings containing CR/LF characters, and is written only after you explicitly choose the copy action. Clipboard failures report platform guidance without exposing raw OS errors.
- **Clean shutdown.** `Ctrl+C` exits with code `130`; invalid input never starts a test run.

### What ApiLab does not protect against

- ApiLab runs on your machine and uses your network access; only test APIs you are authorized to test.
- URLs you enter are displayed in the table and working API list, and successful ones can be copied to your system clipboard. A URL is not a safe place for secrets: do not enter URLs containing sensitive query-string tokens or personal data.
- The clipboard is a shared operating-system resource. Copying working APIs replaces the current clipboard contents when you select that option.
- ApiLab uses Node.js Fetch defaults, including normal TLS certificate validation. It does not bypass certificate checks, pin certificates, or provide anonymity.
- Testing a URL sends a real HTTP request, which remote servers may log. ApiLab cannot control what a remote server records.

No absolute local filesystem paths, personal IP addresses, personal API URLs, credentials, or developer-specific configuration are required for installation or normal use. Examples use the reserved `example.com` domain. If you find a security or privacy issue, follow [SECURITY.md](SECURITY.md).

## 22. License

ApiLab is released under the [MIT License](LICENSE).

The copyright line in `LICENSE` currently reads `Copyright (c) 2026 YOUR NAME`. Replace `YOUR NAME` with the actual copyright holder before publishing. No ownership is claimed by this placeholder.
