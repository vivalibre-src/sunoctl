import type { CleanPlan, PlannedAction, SkippedCandidate, SongCandidate } from "./types.js";
import type { EffectiveTerms, PlanError } from "./types.js";

export interface PlanOptions {
  limit?: number;
  effectiveTerms: EffectiveTerms;
  runTimestamp?: string;
}

export function planNonPublishedClean(candidates: SongCandidate[], options: PlanOptions): CleanPlan {
  const actions: PlannedAction[] = [];
  const skipped: SkippedCandidate[] = [];
  const errors: PlanError[] = [];
  const runTimestamp = options.runTimestamp ?? new Date().toISOString();

  if (candidates.length === 0) {
    errors.push({
      kind: "ui-broken",
      message: "No song rows were discovered.",
      suggestions: ["Open the Suno library in the debug-enabled Chrome window.", "Update row selectors if the Suno UI changed."]
    });
  } else if (candidates.every((song) => !song.hasStatusElement)) {
    errors.push({
      kind: "ui-broken",
      message: "Song rows were discovered, but no status/badge elements were found.",
      suggestions: ["Confirm status badges are visible in Suno.", "Update status selectors if the Suno UI changed."]
    });
  }

  for (const song of candidates) {
    if (song.publicationStatus === "conflict") {
      errors.push({
        kind: "classification-conflict",
        message: `"${song.title}" matched both trash and protect terms.`,
        song,
        suggestions: [
          `Trash matches: ${song.matchedTrashTerms.join(", ") || "none"}`,
          `Protect matches: ${song.matchedProtectTerms.join(", ") || "none"}`,
          "Adjust the trash/protect terms so this status maps to only one side."
        ]
      });
      skipped.push({ song, kind: "unknown", reason: "classification conflict" });
      continue;
    }

    if (song.publicationStatus !== "non-published") {
      skipped.push({
        song,
        kind: song.publicationStatus === "published" ? "protected" : "unknown",
        reason: song.publicationStatus === "uncertain" ? song.reason : "song matched a protect term"
      });
      continue;
    }

    if (!song.createdAt) {
      skipped.push({ song, kind: "missing-date", reason: "planned trash row has no parseable visible date" });
      continue;
    }

    if (options.limit !== undefined && actions.length >= options.limit) {
      skipped.push({ song, kind: "limit", reason: `limit ${options.limit} reached` });
      continue;
    }

    actions.push({ action: "move-to-trash", song });
  }

  actions.sort((left, right) => {
    return Date.parse(left.song.createdAt ?? "") - Date.parse(right.song.createdAt ?? "");
  });

  return {
    candidates,
    actions,
    skipped,
    errors,
    effectiveTerms: options.effectiveTerms,
    limit: options.limit,
    runTimestamp
  };
}

export function planHasPartialClassification(plan: CleanPlan): boolean {
  return plan.skipped.some((skip) => skip.kind === "unknown" || skip.kind === "missing-date");
}

export function exitCodeForPlan(plan: CleanPlan, failureCount: number): 0 | 1 | 2 {
  if (plan.errors.length > 0 || failureCount > 0 || plan.actions.length === 0) {
    return 1;
  }
  return planHasPartialClassification(plan) ? 2 : 0;
}
