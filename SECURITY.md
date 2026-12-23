# Security Policy

## Supported versions

Security fixes are provided for the latest release on the default branch.

| Version | Supported |
| --- | --- |
| 1.0.x | Yes (latest release) |
| Earlier or unpublished versions | No |

## Reporting a vulnerability

Please report security vulnerabilities **privately**. Do not open a public GitHub issue, discussion, or pull request containing vulnerability details.

Once this repository is published on GitHub, use GitHub's private vulnerability reporting:

1. Open the repository on GitHub.
2. Select the **Security** tab.
3. Under **Reporting**, select **Report a vulnerability**.
4. Submit the report through the private GitHub advisory form.

This repository uses the `YOUR_USERNAME/ApiLab` placeholder until it is published; no private contact address is included here. If private vulnerability reporting is not enabled on the published repository, ask the maintainer to enable it through the repository's Security settings rather than disclosing details publicly.

### What to include

- A clear description of the vulnerability and its impact.
- The ApiLab version (or commit) and how it was installed.
- Operating system, Node.js version, and terminal or environment details relevant to the issue.
- Minimal reproduction steps or a proof of concept.
- Any suggested fix or mitigation, if you have one.

Redact real API keys, tokens, cookies, private URLs, personal data, and local paths from reports and logs. Use placeholder values such as `example.com` in reproductions.

## What to expect

Reports are reviewed privately through GitHub's security advisory workflow. The maintainer will investigate, may ask for clarification or a minimal reproduction, and will coordinate disclosure and a fix with the reporter. Please allow time for triage before publicly discussing the issue.

## Scope

In scope:

- Security or privacy flaws in ApiLab's source code, CLI behavior, input handling, terminal output, error messages, clipboard handling, and npm package contents.
- Accidental inclusion of secrets, personal information, or developer-specific configuration in the repository or published package.
- Vulnerabilities introduced by how ApiLab uses its dependencies.

Out of scope:

- Vulnerabilities in third-party APIs or servers that a user chooses to test with ApiLab. ApiLab sends a normal `GET` request to URLs explicitly entered by the user; testing a target does not make ApiLab responsible for that target.
- Reports requiring a user to paste secrets into a URL, run altered code, or otherwise act against their own interests without a flaw in ApiLab.
- General feature requests, documentation typos, or non-security bugs; use the public issue tracker for those.
- Automated scanner output without a concrete, reproducible impact in ApiLab.

## Security and privacy design

ApiLab is built to minimize data exposure:

- No telemetry, analytics, tracking, update checks, or background network requests.
- Only the URLs explicitly entered by the user are requested, with one `GET` per unique normalized URL (plus any redirects followed by Fetch).
- No cookies, authorization headers, request bodies, credentials, or stored configuration are sent.
- URLs with embedded credentials are rejected, and invalid input or rejected arguments are not echoed.
- Entered URLs and results are kept in memory for the current run only; nothing is written to history or log files.
- Remote HTTP reason phrases and displayed URLs are sanitized against terminal control characters and bidirectional overrides; reason phrases are capped at 80 characters.
- Unexpected errors print a generic message without stack traces or raw URL-bearing error objects.
- Clipboard writes happen only after explicit selection, include only `2xx` URLs using newline separators, reject empty or CR/LF-containing strings, and report failures without exposing raw operating-system errors.

These measures reduce risk but are not a guarantee against every threat. In particular:

- Entered URLs are shown in the terminal and working URLs can be copied to the clipboard, so do not put secrets in URL query strings.
- Copying working APIs replaces the current system clipboard contents.
- Testing a URL sends a real request that the remote server may log.
- ApiLab relies on Node.js Fetch defaults for TLS certificate validation and does not provide anonymity or certificate pinning.
- Only test systems you are authorized to test.

## Dependency and release hygiene

- The dependency tree is locked in `package-lock.json`; dependencies are intentionally limited to `cli-table3`, `clipboardy`, and `picocolors`.
- The npm package includes only the runtime source, documentation, license, and package metadata; tests and development files are excluded through `.npmignore`.
- Before a release, maintainers should run `npm audit --omit=dev`, `npm pack --dry-run`, a secret scan of tracked files and history, and the full test suite.
- Real credentials, tokens, personal API URLs, and local environment files must never be committed or published. See `.gitignore` and [CONTRIBUTING.md](CONTRIBUTING.md).
