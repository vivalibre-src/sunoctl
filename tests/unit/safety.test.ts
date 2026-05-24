import { PassThrough } from "node:stream";
import { describe, expect, it } from "vitest";
import { confirmYesNoDefaultYes, parsePositiveInteger } from "../../src/core/safety.js";

describe("parsePositiveInteger", () => {
  it("accepts positive integers", () => {
    expect(parsePositiveInteger("25")).toBe(25);
  });

  it("rejects invalid limits", () => {
    expect(() => parsePositiveInteger("0")).toThrow("--limit");
    expect(() => parsePositiveInteger("1.5")).toThrow("--limit");
  });
});

describe("confirmYesNoDefaultYes", () => {
  it("defaults Enter to yes", async () => {
    await expect(answerPrompt("\n")).resolves.toBe(true);
  });

  it("accepts explicit yes and no answers", async () => {
    await expect(answerPrompt("Y\n")).resolves.toBe(true);
    await expect(answerPrompt("no\n")).resolves.toBe(false);
  });

  it("does not prompt in non-TTY mode", async () => {
    const input = new PassThrough() as PassThrough & { isTTY?: boolean };
    const output = new PassThrough() as PassThrough & { isTTY?: boolean };
    input.isTTY = false;
    output.isTTY = true;

    await expect(confirmYesNoDefaultYes("Start Chrome?", { input, output })).resolves.toBe(false);
  });
});

async function answerPrompt(answer: string): Promise<boolean> {
  const input = new PassThrough() as PassThrough & { isTTY?: boolean };
  const output = new PassThrough() as PassThrough & { isTTY?: boolean };
  input.isTTY = true;
  output.isTTY = true;

  const result = confirmYesNoDefaultYes("Start Chrome?", { input, output });
  setImmediate(() => input.write(answer));
  return result;
}
