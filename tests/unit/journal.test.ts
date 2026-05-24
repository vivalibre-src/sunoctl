import { mkdtemp, readFile } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { describe, expect, it } from "vitest";
import { buildEffectiveTerms } from "../../src/core/classifier.js";
import { createSummary, writeJournal } from "../../src/core/journal.js";
import type { CleanPlan } from "../../src/core/types.js";

describe("journal", () => {
  it("writes JSONL entries", async () => {
    const dir = await mkdtemp(join(tmpdir(), "sunoctl-"));
    const path = join(dir, "run.log");
    const plan: CleanPlan = {
      candidates: [],
      actions: [],
      skipped: [],
      errors: [],
      effectiveTerms: buildEffectiveTerms(),
      runTimestamp: "2026-05-24T00:00:00.000Z"
    };
    const summary = createSummary("dry-run", plan, []);

    await writeJournal(path, {
      timestamp: "2026-05-24T00:00:00.000Z",
      command: "clean non-published",
      summary,
      plan,
      results: []
    });

    const contents = await readFile(path, "utf8");
    expect(JSON.parse(contents)).toMatchObject({ command: "clean non-published", summary });
  });
});
