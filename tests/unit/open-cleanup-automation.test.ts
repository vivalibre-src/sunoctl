import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { LibraryAutomation } from "../../src/core/types.js";
import { UserFacingError } from "../../src/errors/user-facing-errors.js";

const mocks = vi.hoisted(() => ({
  openSunoAutomation: vi.fn(),
  launchChromeWithRemoteDebugging: vi.fn(),
  confirmYesNoDefaultYes: vi.fn(),
  promptToContinue: vi.fn()
}));

vi.mock("../../src/automation/suno-session.js", () => ({
  openSunoAutomation: mocks.openSunoAutomation
}));

vi.mock("../../src/automation/chrome.js", () => ({
  launchChromeWithRemoteDebugging: mocks.launchChromeWithRemoteDebugging
}));

vi.mock("../../src/core/safety.js", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../../src/core/safety.js")>();
  return {
    ...actual,
    confirmYesNoDefaultYes: mocks.confirmYesNoDefaultYes,
    promptToContinue: mocks.promptToContinue
  };
});

const { openCleanupAutomation } = await import("../../src/cli/commands/open-cleanup-automation.js");

describe("openCleanupAutomation", () => {
  const originalStdinIsTTY = process.stdin.isTTY;
  const originalStdoutIsTTY = process.stdout.isTTY;
  let automation: LibraryAutomation;
  let consoleLog: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    vi.clearAllMocks();
    setTty(true);
    consoleLog = vi.spyOn(console, "log").mockImplementation(() => undefined);
    automation = {
      discoverSongs: vi.fn(),
      moveToTrash: vi.fn(),
      verifyMovedToTrash: vi.fn(),
      close: vi.fn()
    };
  });

  afterEach(() => {
    setTty(originalStdinIsTTY, originalStdoutIsTTY);
    consoleLog.mockRestore();
  });

  it("prompts, launches Chrome with Suno, waits for browser interaction, and retries once", async () => {
    const error = chromeConnectionError();
    mocks.openSunoAutomation.mockRejectedValueOnce(error).mockResolvedValueOnce(automation);
    mocks.confirmYesNoDefaultYes.mockResolvedValue(true);
    mocks.promptToContinue.mockResolvedValue(undefined);

    await expect(openCleanupAutomation({ cdpUrl: "http://127.0.0.1:9222" })).resolves.toBe(automation);

    expect(mocks.confirmYesNoDefaultYes).toHaveBeenCalledWith("Start Chrome with remote debugging now?");
    expect(mocks.launchChromeWithRemoteDebugging).toHaveBeenCalledWith("http://127.0.0.1:9222", "https://suno.com");
    expect(mocks.promptToContinue).toHaveBeenCalledWith("Complete any Suno sign-in or browser prompts in Chrome, then press Enter to continue.");
    expect(mocks.openSunoAutomation).toHaveBeenCalledTimes(2);
    expect(consoleLog).toHaveBeenCalledWith("Chrome started successfully.");
  });

  it("returns the original connection error when an interactive user declines startup", async () => {
    const error = chromeConnectionError();
    mocks.openSunoAutomation.mockRejectedValue(error);
    mocks.confirmYesNoDefaultYes.mockResolvedValue(false);

    await expect(openCleanupAutomation({ cdpUrl: "http://127.0.0.1:9222" })).rejects.toBe(error);

    expect(mocks.launchChromeWithRemoteDebugging).not.toHaveBeenCalled();
    expect(mocks.promptToContinue).not.toHaveBeenCalled();
    expect(mocks.openSunoAutomation).toHaveBeenCalledTimes(1);
  });

  it("does not prompt or launch Chrome in JSON mode", async () => {
    const error = chromeConnectionError();
    mocks.openSunoAutomation.mockRejectedValue(error);

    await expect(openCleanupAutomation({ cdpUrl: "http://127.0.0.1:9222", json: true })).rejects.toBe(error);

    expect(mocks.confirmYesNoDefaultYes).not.toHaveBeenCalled();
    expect(mocks.launchChromeWithRemoteDebugging).not.toHaveBeenCalled();
    expect(mocks.promptToContinue).not.toHaveBeenCalled();
    expect(mocks.openSunoAutomation).toHaveBeenCalledTimes(1);
    expect(consoleLog).not.toHaveBeenCalled();
  });

  it("does not prompt or launch Chrome when stdio is not a TTY", async () => {
    const error = chromeConnectionError();
    setTty(false);
    mocks.openSunoAutomation.mockRejectedValue(error);

    await expect(openCleanupAutomation({ cdpUrl: "http://127.0.0.1:9222" })).rejects.toBe(error);

    expect(mocks.confirmYesNoDefaultYes).not.toHaveBeenCalled();
    expect(mocks.launchChromeWithRemoteDebugging).not.toHaveBeenCalled();
    expect(mocks.promptToContinue).not.toHaveBeenCalled();
    expect(mocks.openSunoAutomation).toHaveBeenCalledTimes(1);
    expect(consoleLog).not.toHaveBeenCalled();
  });
});

function chromeConnectionError(): UserFacingError {
  return new UserFacingError(
    "Could not connect to Chrome at http://127.0.0.1:9222.",
    "Start Chrome with --remote-debugging-port=9222 and open Suno in that window."
  );
}

function setTty(stdinIsTTY: boolean | undefined, stdoutIsTTY = stdinIsTTY): void {
  Object.defineProperty(process.stdin, "isTTY", {
    configurable: true,
    value: stdinIsTTY
  });
  Object.defineProperty(process.stdout, "isTTY", {
    configurable: true,
    value: stdoutIsTTY
  });
}
