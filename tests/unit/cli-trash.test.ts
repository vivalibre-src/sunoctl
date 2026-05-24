import { Command } from "commander";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ActionResult, LibraryAutomation, SongCandidate } from "../../src/core/types.js";

const mocks = vi.hoisted(() => ({
  openSunoAutomation: vi.fn(),
  executePlan: vi.fn(),
  confirmExecution: vi.fn()
}));

vi.mock("../../src/automation/suno-session.js", () => ({
  openSunoAutomation: mocks.openSunoAutomation
}));

vi.mock("../../src/core/executor.js", () => ({
  executePlan: mocks.executePlan
}));

vi.mock("../../src/core/safety.js", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../../src/core/safety.js")>();
  return {
    ...actual,
    confirmExecution: mocks.confirmExecution
  };
});

const { registerTrashCommand } = await import("../../src/cli/commands/trash.js");

describe("trash command", () => {
  let automation: LibraryAutomation;
  let exitCode: string | number | null | undefined;
  let consoleLog: ReturnType<typeof vi.spyOn>;
  let consoleTable: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    exitCode = process.exitCode;
    process.exitCode = undefined;
    vi.clearAllMocks();

    automation = {
      discoverSongs: vi.fn().mockResolvedValue([nonPublishedSong()]),
      moveToTrash: vi.fn(),
      verifyMovedToTrash: vi.fn(),
      close: vi.fn().mockResolvedValue(undefined)
    };

    mocks.openSunoAutomation.mockResolvedValue(automation);
    mocks.confirmExecution.mockResolvedValue(true);
    mocks.executePlan.mockImplementation(async (_automation: LibraryAutomation, plan): Promise<ActionResult[]> => [
      {
        action: plan.actions[0],
        status: "success",
        message: "Moved to Trash"
      }
    ]);

    consoleLog = vi.spyOn(console, "log").mockImplementation(() => undefined);
    consoleTable = vi.spyOn(console, "table").mockImplementation(() => undefined);
  });

  afterEach(() => {
    process.exitCode = exitCode;
    consoleLog.mockRestore();
    consoleTable.mockRestore();
  });

  it("invokes execute mode by default for trash --unpublished", async () => {
    await parseTrash("trash", "--unpublished", "--confirm");

    expect(mocks.openSunoAutomation).toHaveBeenCalledOnce();
    expect(mocks.confirmExecution).toHaveBeenCalledWith(expect.objectContaining({ actions: expect.any(Array) }), true);
    expect(mocks.executePlan).toHaveBeenCalledOnce();
    expect(process.exitCode).toBe(0);
  });

  it("previews only for trash --unpublished --dry-run", async () => {
    await parseTrash("trash", "--unpublished", "--dry-run");

    expect(mocks.openSunoAutomation).toHaveBeenCalledOnce();
    expect(mocks.confirmExecution).not.toHaveBeenCalled();
    expect(mocks.executePlan).not.toHaveBeenCalled();
    expect(process.exitCode).toBe(0);
  });

  it("fails before browser automation when --unpublished is missing", async () => {
    await expect(parseTrash("trash")).rejects.toThrow("The only supported trash target is --unpublished.");

    expect(mocks.openSunoAutomation).not.toHaveBeenCalled();
    expect(mocks.executePlan).not.toHaveBeenCalled();
  });

  it("parses shared options on trash --unpublished", async () => {
    await parseTrash(
      "trash",
      "--unpublished",
      "--dry-run",
      "--limit",
      "1",
      "--max-rows",
      "7",
      "--trash-term",
      "private beta",
      "--protect-term",
      "released",
      "--json",
      "--cdp-url",
      "http://127.0.0.1:9333"
    );

    expect(mocks.openSunoAutomation).toHaveBeenCalledWith("http://127.0.0.1:9333");
    expect(automation.discoverSongs).toHaveBeenCalledWith(
      expect.objectContaining({
        maxRows: 7,
        idleScrollPasses: 2,
        terms: expect.objectContaining({
          trashTerms: expect.arrayContaining(["private", "draft", "unpublished", "private beta"]),
          protectTerms: expect.arrayContaining(["published", "public", "released"])
        })
      })
    );
  });
});

async function parseTrash(...args: string[]): Promise<void> {
  const program = new Command();
  program.exitOverride();
  program.name("sunoctl");
  registerTrashCommand(program);
  await program.parseAsync(["node", "sunoctl", ...args]);
}

function nonPublishedSong(): SongCandidate {
  return {
    id: "song-1",
    title: "Song 1",
    statusText: "Private",
    dateText: "Jan 1, 2025",
    createdAt: "2025-01-01T00:00:00.000Z",
    hasStatusElement: true,
    matchedTrashTerms: ["private"],
    matchedProtectTerms: [],
    publicationStatus: "non-published",
    reason: "non-published marker detected"
  };
}
