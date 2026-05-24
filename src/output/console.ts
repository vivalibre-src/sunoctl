import type { ActionResult, CleanPlan, RunSummary } from "../core/types.js";

export function printPlan(plan: CleanPlan): void {
  console.log(`Found ${plan.candidates.length} song(s). Planned ${plan.actions.length} move(s) to Trash.`);
  console.log(`Effective trash terms: ${plan.effectiveTerms.trashTerms.join(", ") || "(none)"}`);
  console.log(`Effective protect terms: ${plan.effectiveTerms.protectTerms.join(", ") || "(none)"}`);

  if (plan.errors.length > 0) {
    console.log("");
    console.log("Blocking errors:");
    console.table(
      plan.errors.map((error) => ({
        kind: error.kind,
        song: error.song?.title ?? "",
        message: error.message,
        suggestions: error.suggestions.join(" | ")
      }))
    );
  }

  if (plan.actions.length > 0) {
    console.log("");
    console.log("Planned moves:");
    console.table(
      plan.actions.map((action, index) => ({
        "#": index + 1,
        title: action.song.title,
        date: action.song.dateText ?? "",
        status: action.song.statusText ?? "",
        reason: action.song.reason
      }))
    );
  }

  if (plan.skipped.length > 0) {
    console.log("");
    console.log(`Skipped ${plan.skipped.length} song(s).`);
    console.table(
      plan.skipped.map((skip) => ({
        title: skip.song.title,
        kind: skip.kind,
        status: skip.song.statusText ?? "",
        date: skip.song.dateText ?? "",
        reason: skip.reason
      }))
    );
  }
}

export function printDestructiveWarning(plan: CleanPlan): void {
  console.log("");
  console.log("WARNING: execute mode will move the planned songs to Suno Trash.");
  console.log(`This run will attempt ${plan.actions.length} move(s). It will not permanently delete songs.`);
}

export function printResults(results: ActionResult[]): void {
  if (results.length === 0) {
    return;
  }

  console.log("");
  console.log("Results:");
  console.table(
    results.map((result, index) => ({
      "#": index + 1,
      title: result.action.song.title,
      status: result.status,
      message: result.message
    }))
  );
}

export function printSummary(summary: RunSummary): void {
  console.log("");
  console.log("Summary:");
  console.table([summary]);
}
