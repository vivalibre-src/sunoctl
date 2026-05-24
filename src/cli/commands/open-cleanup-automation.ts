import { launchChromeWithRemoteDebugging } from "../../automation/chrome.js";
import { openSunoAutomation } from "../../automation/suno-session.js";
import { canUseInteractivePrompts } from "../../core/interactive.js";
import { confirmYesNoDefaultYes, promptToContinue } from "../../core/safety.js";
import type { LibraryAutomation } from "../../core/types.js";
import { UserFacingError } from "../../errors/user-facing-errors.js";

const SUNO_URL = "https://suno.com";

export interface CleanupAutomationOptions {
  cdpUrl: string;
  json?: boolean;
}

export async function openCleanupAutomation(options: CleanupAutomationOptions): Promise<LibraryAutomation> {
  try {
    return await openSunoAutomation(options.cdpUrl);
  } catch (error) {
    if (!isChromeCdpConnectionError(error) || !canUseInteractivePrompts(options.json)) {
      throw error;
    }

    const shouldLaunch = await confirmYesNoDefaultYes("Start Chrome with remote debugging now?");
    if (!shouldLaunch) {
      throw error;
    }

    await launchChromeWithRemoteDebugging(options.cdpUrl, SUNO_URL);
    await promptToContinue("Complete any Suno sign-in or browser prompts in Chrome, then press Enter to continue.");
    const automation = await openSunoAutomation(options.cdpUrl);
    console.log("Chrome started successfully.");
    return automation;
  }
}

function isChromeCdpConnectionError(error: unknown): boolean {
  return error instanceof UserFacingError && error.message.startsWith("Could not connect to Chrome at ");
}
