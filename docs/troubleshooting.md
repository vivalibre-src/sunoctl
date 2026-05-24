# Troubleshooting

Run:

```bash
sunoctl doctor
```

Common issues:

- Chrome is not running with `--remote-debugging-port=9222`.
- On macOS in an interactive terminal, `sunoctl doctor` may offer to start the debug Chrome session. Press Enter or `Y` to allow it, or `N` to decline.
- On Linux, start Chrome or Chromium manually with `--remote-debugging-port=9222`; automatic startup is macOS-only.
- The active Chrome profile is not signed in to Suno.
- Suno changed its UI, so selectors may need updating in `src/automation/selectors.ts`.
- A modal or browser prompt is blocking the visible page.
