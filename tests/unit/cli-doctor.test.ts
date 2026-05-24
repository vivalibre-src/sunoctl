import { Command } from "commander";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { DoctorCheck } from "../../src/automation/chrome.js";

const mocks = vi.hoisted(() => ({
  runDoctor: vi.fn(),
  launchChromeWithRemoteDebugging: vi.fn(),
  confirmYesNoDefaultYes: vi.fn()
}));

vi.mock("../../src/automation/chrome.js", () => ({
  DEFAULT_CDP_URL: "http://127.0.0.1:9222",
  runDoctor: mocks.runDoctor,
  launchChromeWithRemoteDebugging: mocks.launchChromeWithRemoteDebugging
}));

vi.mock("../../src/core/safety.js", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../../src/core/safety.js")>();
  return {
    ...actual,
    confirmYesNoDefaultYes: mocks.confirmYesNoDefaultYes
  };
});

const { registerDoctorCommand } = await import("../../src/cli/commands/doctor.js");

describe("doctor command Chrome startup prompt", () => {
  let exitCode: string | number | null | undefined;
  let consoleTable: ReturnType<typeof vi.spyOn>;
  let consoleLog: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    exitCode = process.exitCode;
    process.exitCode = undefined;
    vi.clearAllMocks();
    consoleTable = vi.spyOn(console, "table").mockImplementation(() => undefined);
    consoleLog = vi.spyOn(console, "log").mockImplementation(() => undefined);
  });

  afterEach(() => {
    process.exitCode = exitCode;
    consoleTable.mockRestore();
    consoleLog.mockRestore();
  });

  it("launches Chrome and reruns checks when the user confirms", async () => {
    mocks.runDoctor.mockResolvedValueOnce(cdpFailedChecks()).mockResolvedValueOnce(allOkChecks());
    mocks.confirmYesNoDefaultYes.mockResolvedValue(true);

    await parseDoctor("doctor");

    expect(mocks.confirmYesNoDefaultYes).toHaveBeenCalledWith("Start Chrome with remote debugging now?");
    expect(mocks.launchChromeWithRemoteDebugging).toHaveBeenCalledWith("http://127.0.0.1:9222");
    expect(mocks.runDoctor).toHaveBeenCalledTimes(2);
    expect(process.exitCode).toBeUndefined();
  });

  it("does not launch Chrome when the user declines", async () => {
    mocks.runDoctor.mockResolvedValue(cdpFailedChecks());
    mocks.confirmYesNoDefaultYes.mockResolvedValue(false);

    await parseDoctor("doctor");

    expect(mocks.launchChromeWithRemoteDebugging).not.toHaveBeenCalled();
    expect(mocks.runDoctor).toHaveBeenCalledTimes(1);
    expect(process.exitCode).toBe(1);
  });

  it("does not prompt or launch in JSON mode", async () => {
    mocks.runDoctor.mockResolvedValue(cdpFailedChecks());

    await parseDoctor("doctor", "--json");

    expect(mocks.confirmYesNoDefaultYes).not.toHaveBeenCalled();
    expect(mocks.launchChromeWithRemoteDebugging).not.toHaveBeenCalled();
    expect(consoleLog).toHaveBeenCalledWith(expect.stringContaining('"checks"'));
    expect(process.exitCode).toBe(1);
  });

  it("does not offer automatic startup when only manual startup is supported", async () => {
    mocks.runDoctor.mockResolvedValue([
      { name: "Platform", ok: true, message: "running on Linux; start Chrome or Chromium manually with remote debugging" },
      { name: "Node.js", ok: true, message: "Node 23.11.0" },
      { name: "Chrome auto-start", ok: true, message: "not available on this platform; use manual Chrome or Chromium startup" },
      { name: "Chrome CDP", ok: false, message: "not reachable at http://127.0.0.1:9222" }
    ]);

    await parseDoctor("doctor");

    expect(mocks.confirmYesNoDefaultYes).not.toHaveBeenCalled();
    expect(mocks.launchChromeWithRemoteDebugging).not.toHaveBeenCalled();
    expect(process.exitCode).toBe(1);
  });
});

async function parseDoctor(...args: string[]): Promise<void> {
  const program = new Command();
  program.exitOverride();
  program.name("sunoctl");
  registerDoctorCommand(program);
  await program.parseAsync(["node", "sunoctl", ...args]);
}

function cdpFailedChecks(): DoctorCheck[] {
  return [
    { name: "Platform", ok: true, message: "running on macOS" },
    { name: "Node.js", ok: true, message: "Node 23.11.0" },
    { name: "Chrome auto-start", ok: true, message: "/Applications/Google Chrome.app" },
    { name: "Chrome CDP", ok: false, message: "not reachable at http://127.0.0.1:9222" }
  ];
}

function allOkChecks(): DoctorCheck[] {
  return cdpFailedChecks().map((check) =>
    check.name === "Chrome CDP" ? { ...check, ok: true, message: "reachable at http://127.0.0.1:9222" } : check
  );
}
