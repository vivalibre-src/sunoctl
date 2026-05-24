import type { Command } from "commander";
import { DEFAULT_CDP_URL } from "../../automation/chrome.js";
import { parsePositiveInteger } from "../../core/safety.js";
import { UserFacingError } from "../../errors/user-facing-errors.js";
import { runNonPublishedClean } from "./run-non-published-clean.js";
import type { NonPublishedCleanOptions } from "./run-non-published-clean.js";

interface TrashOptions extends NonPublishedCleanOptions {
  unpublished?: boolean;
}

function collect(value: string, previous: string[] = []): string[] {
  return [...previous, value];
}

export function registerTrashCommand(program: Command): void {
  program
    .command("trash")
    .description("Move supported Suno library targets to Suno Trash.")
    .option("--unpublished", "Move confidently detected unpublished songs to Suno Trash.")
    .option("--dry-run", "Preview actions without changing Suno.")
    .option("--confirm", "Skip interactive confirmation in execute mode.")
    .option("--limit <count>", "Maximum number of songs to move.", parsePositiveInteger)
    .option("--max-rows <count>", "Maximum number of rows to scan while scrolling.", parsePositiveInteger, 1000)
    .option("--trash-term <term>", "Visible status term that marks a song for Trash. Repeatable.", collect, [])
    .option("--protect-term <term>", "Visible status term that protects a song from Trash. Repeatable.", collect, [])
    .option("--json", "Print machine-readable JSON.")
    .option("--log-file <path>", "Append a structured JSONL run log.")
    .option("--cdp-url <url>", "Chrome DevTools Protocol URL.", DEFAULT_CDP_URL)
    .action(async (options: TrashOptions) => {
      if (!options.unpublished) {
        throw new UserFacingError("The only supported trash target is --unpublished.");
      }

      await runNonPublishedClean(options, {
        commandName: "trash --unpublished",
        defaultMode: "execute"
      });
    });
}
