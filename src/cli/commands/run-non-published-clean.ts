import { buildEffectiveTerms } from "../../core/classifier.js";
import type { BuildTermsOptions } from "../../core/classifier.js";
import { executePlan } from "../../core/executor.js";
import { canUseInteractivePrompts, promptForTermFixes } from "../../core/interactive.js";
import { createSummary, writeJournal } from "../../core/journal.js";
import { exitCodeForPlan, planNonPublishedClean } from "../../core/planner.js";
import { confirmExecution } from "../../core/safety.js";
import type { ActionResult, CleanPlan } from "../../core/types.js";
import { UserFacingError } from "../../errors/user-facing-errors.js";
import { printDestructiveWarning, printPlan, printResults, printSummary } from "../../output/console.js";
import { printJson } from "../../output/json.js";
import { openCleanupAutomation } from "./open-cleanup-automation.js";

export interface NonPublishedCleanOptions {
  dryRun?: boolean;
  execute?: boolean;
  confirm?: boolean;
  limit?: number;
  maxRows?: number;
  trashTerm?: string[];
  protectTerm?: string[];
  json?: boolean;
  logFile?: string;
  cdpUrl: string;
}

export interface NonPublishedCleanRunConfig {
  commandName: string;
  defaultMode: "dry-run" | "execute";
}

export async function runNonPublishedClean(options: NonPublishedCleanOptions, config: NonPublishedCleanRunConfig): Promise<void> {
  if (options.dryRun && options.execute) {
    throw new UserFacingError("Choose either --dry-run or --execute, not both.");
  }

  const mode = options.dryRun ? "dry-run" : options.execute ? "execute" : config.defaultMode;
  const automation = await openCleanupAutomation({
    cdpUrl: options.cdpUrl,
    json: options.json
  });
  const runDate = new Date();
  let termOptions: BuildTermsOptions = {
    trashTerms: options.trashTerm,
    protectTerms: options.protectTerm
  };

  try {
    let plan = await createDryRunPlan();
    while (plan.errors.length > 0 && canUseInteractivePrompts(options.json)) {
      const nextTerms = await promptForTermFixes(plan, termOptions);
      if (!nextTerms) {
        break;
      }
      termOptions = nextTerms;
      plan = await createDryRunPlan();
    }

    let results: ActionResult[] = [];

    if (!options.json) {
      printPlan(plan);
    }

    if (plan.errors.length > 0) {
      await finish(plan, results);
      process.exitCode = 1;
      return;
    }

    if (plan.actions.length === 0) {
      if (!options.json) {
        console.log("No songs are planned for Trash.");
      }
      await finish(plan, results);
      process.exitCode = 1;
      return;
    }

    if (mode === "execute") {
      if (!options.json) {
        console.log("");
        console.log(`Preflight complete. Planned ${plan.actions.length} move(s) to Suno Trash.`);
        printDestructiveWarning(plan);
      }
      const confirmed = await confirmExecution(plan, options.confirm === true);
      if (!confirmed) {
        throw new UserFacingError("Execution was not confirmed; no songs were moved.");
      }
      results = await executePlan(automation, plan);
    }

    await finish(plan, results);
  } finally {
    await automation.close();
  }

  async function createDryRunPlan(): Promise<CleanPlan> {
    const effectiveTerms = buildEffectiveTerms(termOptions);
    const candidates = await automation.discoverSongs({
      maxRows: options.maxRows,
      idleScrollPasses: 2,
      terms: effectiveTerms,
      runDate
    });
    return planNonPublishedClean(candidates, {
      limit: options.limit,
      effectiveTerms,
      runTimestamp: runDate.toISOString()
    });
  }

  async function finish(plan: CleanPlan, results: ActionResult[]): Promise<void> {
    const summary = createSummary(mode, plan, results);
    await writeJournal(options.logFile, {
      timestamp: new Date().toISOString(),
      command: config.commandName,
      summary,
      plan,
      results
    });

    if (options.json) {
      printJson(plan, results, summary);
    } else {
      printResults(results);
      printSummary(summary);
    }

    process.exitCode = exitCodeForPlan(plan, summary.failureCount);
  }
}
