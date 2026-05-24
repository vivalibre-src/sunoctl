import type { Command } from "commander";
import { DEFAULT_CDP_URL, launchChromeWithRemoteDebugging, runDoctor } from "../../automation/chrome.js";
import { confirmYesNoDefaultYes } from "../../core/safety.js";
import type { DoctorCheck } from "../../automation/chrome.js";

interface DoctorOptions {
  cdpUrl: string;
  json?: boolean;
}

export function registerDoctorCommand(program: Command): void {
  program
    .command("doctor")
    .description("Check platform, Node, Chrome startup support, and Chrome DevTools connectivity.")
    .option("--cdp-url <url>", "Chrome DevTools Protocol URL", DEFAULT_CDP_URL)
    .option("--json", "Print machine-readable JSON.")
    .action(async (options: DoctorOptions) => {
      let checks = await runDoctor(options.cdpUrl);

      if (options.json) {
        console.log(JSON.stringify({ checks }, null, 2));
      } else {
        printChecks(checks);
        if (shouldOfferChromeStartup(checks)) {
          const shouldLaunch = await confirmYesNoDefaultYes("Start Chrome with remote debugging now?");
          if (shouldLaunch) {
            await launchChromeWithRemoteDebugging(options.cdpUrl);
            console.log("Re-running doctor...");
            checks = await runDoctor(options.cdpUrl);
            printChecks(checks);
          }
        }
      }

      if (checks.some((check) => !check.ok)) {
        process.exitCode = 1;
      }
    });
}

function printChecks(checks: DoctorCheck[]): void {
  console.table(
    checks.map((check) => ({
      check: check.name,
      status: check.ok ? "ok" : "fail",
      message: check.message
    }))
  );
}

function shouldOfferChromeStartup(checks: DoctorCheck[]): boolean {
  const autoStart = checks.find((check) => check.name === "Chrome auto-start");
  return Boolean(autoStart?.ok && autoStart.message.includes("/Applications") && checks.find((check) => check.name === "Chrome CDP")?.ok === false);
}
