# Safety Model

`clean non-published` is dry-run by default and requires `--execute` before it can move songs to Trash. `trash --unpublished` has execute intent by default, but still runs a dry-run preflight and requires interactive confirmation unless `--confirm` is provided.

The cleaner only moves items to Suno Trash. It never permanently deletes content.

`--execute` runs the same dry-run preflight before acting. Status classification uses visible status/badge elements only, with no whole-row fallback. Unknown, no-status, and undated rows are skipped and reported. Conflicting trash/protect term matches block execution until fixed.

Failed UI actions are logged, and three consecutive move/verify failures stop the run.
