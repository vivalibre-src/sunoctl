# sunoctl

`sunoctl` is an unofficial CLI for safely performing user-directed bulk actions against an already-authenticated Suno session in Google Chrome or Chromium. It automates the visible Suno web app through Chrome DevTools Protocol and does not use or claim an official Suno API. It is not affiliated with or endorsed by Suno.

`sunoctl trash --unpublished` plans and moves confidently detected unpublished songs to Suno Trash after confirmation. The older `sunoctl clean non-published` command remains available for dry-run-first cleanup. Neither command performs permanent deletion.

## Requirements

- macOS, or Linux with a manually started Chrome/Chromium CDP session
- Node.js 22 LTS or newer
- Google Chrome or Chromium
- A Chrome profile where you are already signed in to Suno

## Chrome Setup

On macOS, launch a dedicated Chrome profile with remote debugging enabled:

```bash
open -na "Google Chrome" --args \
  --remote-debugging-port=9222 \
  --user-data-dir="$HOME/.sunoctl/chrome-profile"
```

Open Suno in that Chrome window and sign in. Keep the window visible while `sunoctl` runs.

If Chrome DevTools is not reachable, `sunoctl doctor` can offer to start this Chrome profile for you. Press Enter or `Y` to allow it, or `N` to leave Chrome unchanged.

If Chrome DevTools is not reachable during `trash --unpublished` or `clean non-published`, `sunoctl` can offer to start this Chrome profile and open Suno for you. Complete any Suno sign-in or browser prompts in Chrome, then return to the terminal and press Enter to continue.

On Linux, automatic browser startup is not supported. Start Chrome or Chromium yourself with a remote debugging port, then open Suno and sign in:

```bash
google-chrome \
  --remote-debugging-port=9222 \
  --user-data-dir="$HOME/.sunoctl/chrome-profile"
```

If your distribution installs Chromium instead, replace `google-chrome` with the appropriate executable, such as `chromium` or `chromium-browser`.

## Usage

Dry-run is the default:

```bash
sunoctl clean non-published
```

Move planned songs to Trash:

```bash
sunoctl clean non-published --execute
```

Trash unpublished songs with execute intent after preflight and confirmation:

```bash
sunoctl trash --unpublished
sunoctl trash --unpublished --limit 25
sunoctl trash --unpublished --dry-run
```

Useful options:

```bash
sunoctl doctor
sunoctl clean non-published --dry-run
sunoctl clean non-published --execute --limit 25
sunoctl trash --unpublished --trash-term private --protect-term published
sunoctl trash --unpublished --confirm
sunoctl clean non-published --trash-term private --protect-term published
sunoctl clean non-published --max-rows 1000
sunoctl clean non-published --execute --confirm
sunoctl clean non-published --execute --json --log-file ./sunoctl.log
```

## Safety Model

- `clean non-published` requires `--execute` before anything can be moved to Trash.
- `trash --unpublished` has execute intent by default, but still runs preflight first and asks for confirmation unless `--confirm` is passed.
- `--execute` runs a dry-run preflight before acting.
- Execution asks for interactive confirmation unless `--confirm` is passed.
- Status matching uses visible status/badge text only. Whole-row text is not used.
- Built-in trash terms are `private`, `draft`, and `unpublished`.
- Built-in protect terms are `published` and `public`.
- `--trash-term` and `--protect-term` extend the built-in terms.
- Unknown, no-status, and undated rows are skipped and reported.
- Conflicting term matches block execution.
- `--limit N` caps planned trash actions.
- `--max-rows N` caps scroll discovery; the default is 1000.
- Repeated UI failures stop execution.
- Run logs include a per-row audit, skipped items, attempted actions, successes, and failures.

## Recovery

`sunoctl` moves songs to Suno Trash only. If you moved something accidentally, open Suno Trash in the web app and restore it manually.

## Development

```bash
npm install
npm run ci
npm link
```

Tests use fixture pages and do not require a live Suno account.

## License

AGPL-3.0-or-later.
