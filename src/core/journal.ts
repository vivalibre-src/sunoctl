import { appendFile } from "node:fs/promises";
import type { ActionResult, CleanPlan, RunSummary } from "./types.js";

export interface JournalEntry {
  timestamp: string;
  command: string;
  summary: RunSummary;
  plan: CleanPlan;
  results: ActionResult[];
}

export function createSummary(mode: "dry-run" | "execute", plan: CleanPlan, results: ActionResult[]): RunSummary {
  return {
    mode,
    candidateCount: plan.candidates.length,
    plannedCount: plan.actions.length,
    skippedCount: plan.skipped.length,
    errorCount: plan.errors.length,
    attemptedCount: results.length,
    successCount: results.filter((result) => result.status === "success").length,
    failureCount: results.filter((result) => result.status === "failed").length
  };
}

export async function writeJournal(path: string | undefined, entry: JournalEntry): Promise<void> {
  if (!path) {
    return;
  }
  await appendFile(path, `${JSON.stringify(entry)}\n`, "utf8");
}
