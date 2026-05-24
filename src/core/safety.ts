import { createInterface } from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import type { CleanPlan } from "./types.js";

export function parsePositiveInteger(value: string): number {
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 1) {
    throw new Error("--limit must be a positive integer");
  }
  return parsed;
}

export async function confirmExecution(plan: CleanPlan, confirmed: boolean): Promise<boolean> {
  if (confirmed) {
    return true;
  }

  const rl = createInterface({ input, output });
  try {
    const answer = await rl.question(`Move ${plan.actions.length} song(s) to Suno Trash? [y/N] `);
    return ["y", "yes"].includes(answer.trim().toLowerCase());
  } finally {
    rl.close();
  }
}

interface PromptStreams {
  input?: NodeJS.ReadableStream & { isTTY?: boolean };
  output?: NodeJS.WritableStream & { isTTY?: boolean };
}

export async function confirmYesNoDefaultYes(question: string, streams: PromptStreams = {}): Promise<boolean> {
  const promptInput = streams.input ?? input;
  const promptOutput = streams.output ?? output;

  if (!promptInput.isTTY || !promptOutput.isTTY) {
    return false;
  }

  const rl = createInterface({ input: promptInput, output: promptOutput });
  try {
    while (true) {
      const answer = (await rl.question(`${question} [Y/n] `)).trim().toLowerCase();
      if (answer === "" || answer === "y" || answer === "yes") {
        return true;
      }
      if (answer === "n" || answer === "no") {
        return false;
      }
      promptOutput.write("Please answer Y or N.\n");
    }
  } finally {
    rl.close();
  }
}

export async function promptToContinue(question: string, streams: PromptStreams = {}): Promise<void> {
  const promptInput = streams.input ?? input;
  const promptOutput = streams.output ?? output;

  const rl = createInterface({ input: promptInput, output: promptOutput });
  try {
    await rl.question(`${question} `);
  } finally {
    rl.close();
  }
}
