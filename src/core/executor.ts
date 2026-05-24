import type { ActionResult, CleanPlan, LibraryAutomation } from "./types.js";

export interface ExecuteOptions {
  maxConsecutiveFailures?: number;
}

export async function executePlan(
  automation: LibraryAutomation,
  plan: CleanPlan,
  options: ExecuteOptions = {}
): Promise<ActionResult[]> {
  const maxConsecutiveFailures = options.maxConsecutiveFailures ?? 3;
  const results: ActionResult[] = [];
  let consecutiveFailures = 0;

  for (const action of plan.actions) {
    const result = await automation.moveToTrash(action.song);
    if (result.status === "success") {
      const verified = await automation.verifyMovedToTrash(action.song);
      if (!verified) {
        results.push({
          action,
          status: "failed",
          message: "move appeared to succeed, but verification failed"
        });
        consecutiveFailures += 1;
      } else {
        results.push(result);
        consecutiveFailures = 0;
      }
    } else {
      results.push(result);
      consecutiveFailures += 1;
    }

    if (consecutiveFailures >= maxConsecutiveFailures) {
      break;
    }
  }

  return results;
}
