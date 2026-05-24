import type { ActionResult, CleanPlan, RunSummary } from "../core/types.js";

export function printJson(plan: CleanPlan, results: ActionResult[], summary: RunSummary): void {
  console.log(JSON.stringify({ plan, results, summary }, null, 2));
}
