# Adding Filters and Actions

New filters and actions should use the shared planner and executor types in `src/core/types.ts`.

Rules for destructive actions:

- Dry-run remains the default.
- `--execute` is mandatory for mutation.
- Confirmation and journaling are inherited.
- Verification is required after each attempted UI action.
- Selectors stay isolated in `src/automation/selectors.ts`.
