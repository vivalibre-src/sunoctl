import { describe, expect, it } from "vitest";
import { buildEffectiveTerms } from "../../src/core/classifier.js";
import { executePlan } from "../../src/core/executor.js";
import type { ActionResult, LibraryAutomation, PlannedAction, SongCandidate } from "../../src/core/types.js";

function song(id: string): SongCandidate {
  return {
    id,
    title: id,
    hasStatusElement: true,
    statusText: "Private",
    dateText: "May 1, 2026",
    createdAt: "2026-05-01T00:00:00.000Z",
    matchedTrashTerms: ["private"],
    matchedProtectTerms: [],
    publicationStatus: "non-published",
    reason: "test"
  };
}

describe("executePlan", () => {
  it("stops after repeated failures", async () => {
    const actions: PlannedAction[] = [song("a"), song("b"), song("c")].map((candidate) => ({
      action: "move-to-trash",
      song: candidate
    }));
    const automation: LibraryAutomation = {
      discoverSongs: async () => [],
      moveToTrash: async (candidate): Promise<ActionResult> => ({
        action: { action: "move-to-trash", song: candidate },
        status: "failed",
        message: "failed"
      }),
      verifyMovedToTrash: async () => false,
      close: async () => undefined
    };

    const results = await executePlan(
      automation,
      {
        candidates: actions.map((action) => action.song),
        actions,
        skipped: [],
        errors: [],
        effectiveTerms: buildEffectiveTerms(),
        runTimestamp: "2026-05-24T00:00:00.000Z"
      },
      { maxConsecutiveFailures: 2 }
    );

    expect(results).toHaveLength(2);
  });
});
