import { stdin as input, stdout as output } from "node:process";
import { createInterface } from "node:readline/promises";
import { buildEffectiveTerms, normalizeTerm } from "./classifier.js";
import type { BuildTermsOptions } from "./classifier.js";
import type { CleanPlan } from "./types.js";

export function canUseInteractivePrompts(json: boolean | undefined): boolean {
  return !json && Boolean(input.isTTY && output.isTTY);
}

export async function promptForTermFixes(plan: CleanPlan, options: BuildTermsOptions): Promise<BuildTermsOptions | undefined> {
  const conflicts = plan.errors.filter((error) => error.kind === "classification-conflict");
  if (conflicts.length === 0) {
    return undefined;
  }

  console.log("");
  console.log("Classification conflicts need term fixes before any action can run.");
  for (const conflict of conflicts) {
    console.log(`- ${conflict.message}`);
    for (const suggestion of conflict.suggestions) {
      console.log(`  ${suggestion}`);
    }
  }

  const rl = createInterface({ input, output });
  try {
    const next: BuildTermsOptions = cloneOptions(options);
    console.log("");
    console.log("Enter fixes one at a time: add-trash <term>, add-protect <term>, remove-trash <term>, remove-protect <term>, rerun, or abort.");

    while (true) {
      const answer = (await rl.question("sunoctl fix> ")).trim();
      const [command, ...termParts] = answer.split(/\s+/);
      const term = normalizeTerm(termParts.join(" "));

      if (command === "abort") {
        return undefined;
      }
      if (command === "rerun") {
        return next;
      }
      if (!term) {
        console.log("Provide a term, or enter rerun/abort.");
        continue;
      }

      if (command === "add-trash") addTerm(next, "trashTerms", term);
      else if (command === "add-protect") addTerm(next, "protectTerms", term);
      else if (command === "remove-trash") addTerm(next, "disabledTrashTerms", term);
      else if (command === "remove-protect") addTerm(next, "disabledProtectTerms", term);
      else {
        console.log("Unknown fix. Use add-trash, add-protect, remove-trash, remove-protect, rerun, or abort.");
        continue;
      }

      const effective = buildEffectiveTerms(next);
      console.log(`Effective trash terms: ${effective.trashTerms.join(", ") || "(none)"}`);
      console.log(`Effective protect terms: ${effective.protectTerms.join(", ") || "(none)"}`);
    }
  } finally {
    rl.close();
  }
}

function cloneOptions(options: BuildTermsOptions): BuildTermsOptions {
  return {
    trashTerms: [...(options.trashTerms ?? [])],
    protectTerms: [...(options.protectTerms ?? [])],
    disabledTrashTerms: [...(options.disabledTrashTerms ?? [])],
    disabledProtectTerms: [...(options.disabledProtectTerms ?? [])]
  };
}

function addTerm(options: BuildTermsOptions, key: keyof BuildTermsOptions, term: string): void {
  const existing = options[key] ?? [];
  options[key] = [...new Set([...existing, term])];
}
