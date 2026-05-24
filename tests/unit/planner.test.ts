import { describe, expect, it } from "vitest";
import { buildEffectiveTerms, classifyStatusText } from "../../src/core/classifier.js";
import { exitCodeForPlan, planNonPublishedClean } from "../../src/core/planner.js";
import type { SongCandidate } from "../../src/core/types.js";

const terms = buildEffectiveTerms();

const songs: SongCandidate[] = [
  {
    id: "published",
    title: "Published Song",
    hasStatusElement: true,
    statusText: "Published",
    dateText: "May 1, 2026",
    createdAt: "2026-05-01T00:00:00.000Z",
    matchedTrashTerms: [],
    matchedProtectTerms: ["published"],
    publicationStatus: "published",
    reason: "published marker detected"
  },
  {
    id: "private",
    title: "Private Song",
    hasStatusElement: true,
    statusText: "Private",
    dateText: "May 2, 2026",
    createdAt: "2026-05-02T00:00:00.000Z",
    matchedTrashTerms: ["private"],
    matchedProtectTerms: [],
    publicationStatus: "non-published",
    reason: "non-published marker detected"
  },
  {
    id: "unknown",
    title: "Unknown Song",
    hasStatusElement: true,
    statusText: "Queued",
    dateText: "May 3, 2026",
    createdAt: "2026-05-03T00:00:00.000Z",
    matchedTrashTerms: [],
    matchedProtectTerms: [],
    publicationStatus: "uncertain",
    reason: "no reliable publication marker detected"
  }
];

describe("planNonPublishedClean", () => {
  it("plans only non-published songs", () => {
    const plan = planNonPublishedClean(songs, { effectiveTerms: terms });

    expect(plan.actions).toHaveLength(1);
    expect(plan.actions[0]?.song.id).toBe("private");
    expect(plan.skipped.map((skip) => skip.song.id)).toEqual(["published", "unknown"]);
  });

  it("applies limits without trashing overflow", () => {
    const plan = planNonPublishedClean(
      [
        songs[1]!,
        { ...songs[1]!, id: "private-2", title: "Private Song 2" }
      ],
      { limit: 1, effectiveTerms: terms }
    );

    expect(plan.actions).toHaveLength(1);
    expect(plan.skipped[0]?.reason).toBe("limit 1 reached");
  });

  it("detects term conflicts without substring matching published inside unpublished", () => {
    expect(classifyStatusText("Unpublished", terms)).toMatchObject({
      publicationStatus: "non-published",
      matchedTrashTerms: ["unpublished"],
      matchedProtectTerms: []
    });

    const conflict = classifyStatusText("Private Public", terms);
    expect(conflict.publicationStatus).toBe("conflict");
  });

  it("blocks conflicted plans", () => {
    const plan = planNonPublishedClean(
      [
        {
          ...songs[1]!,
          id: "conflict",
          statusText: "Private Public",
          matchedTrashTerms: ["private"],
          matchedProtectTerms: ["public"],
          publicationStatus: "conflict"
        }
      ],
      { effectiveTerms: terms }
    );

    expect(plan.errors[0]?.kind).toBe("classification-conflict");
    expect(exitCodeForPlan(plan, 0)).toBe(1);
  });

  it("returns exit 2 for planned actions with partial classification skips", () => {
    const plan = planNonPublishedClean(songs, { effectiveTerms: terms });

    expect(exitCodeForPlan(plan, 0)).toBe(2);
  });

  it("returns exit 1 when no actions are planned", () => {
    const plan = planNonPublishedClean([songs[0]!], { effectiveTerms: terms });

    expect(exitCodeForPlan(plan, 0)).toBe(1);
  });
});
