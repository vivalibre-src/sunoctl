# Agent Instructions

## Agentic Review Gate

Before considering any implementation task complete, run agentic review rounds against the final diff.

Each review round must run these three reviewers in parallel:

- `github-maintainer`: ensures the repo meets a high bar for a production-ready GitHub npm repo, including code quality, docs, metadata, CI, licensing, packaging, and supporting artifacts.
- `suno-sme`: ensures the code complies with Suno restrictions and policies for user access through free or subscribed tier plans.
- `npm-coder`: ensures npm best practices are followed across package scripts, dependency usage, module format, TypeScript/build output, tests, and publish readiness.

Each reviewer must explicitly report that they found nothing above nits before the task may be treated as complete. If a reviewer finds any issue above nit severity, address it and run another review round.

Always close review threads at the end of each review round.

Do not run more than three agentic review rounds without user input. If a task would require a fourth round, stop and ask the user how to proceed.

After all reviewers are happy with a change, create a git commit for the reviewed change using a production-grade commit message.
