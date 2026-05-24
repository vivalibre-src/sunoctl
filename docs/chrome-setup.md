# Chrome Setup

`sunoctl` connects to an existing Chrome session over Chrome DevTools Protocol at `http://127.0.0.1:9222`.

Start a dedicated Chrome profile:

```bash
open -na "Google Chrome" --args \
  --remote-debugging-port=9222 \
  --user-data-dir="$HOME/.sunoctl/chrome-profile"
```

Sign in to Suno in that window. Keep the window open and visible while commands run.

When Chrome DevTools is not reachable during `trash --unpublished` or `clean non-published`, `sunoctl` can offer to start this dedicated profile and open Suno for you. Complete any Suno sign-in or browser prompts in Chrome, then return to the terminal and press Enter to continue.
