import { connectToChrome, findSunoPage } from "./chrome.js";
import { SunoLibraryAutomation } from "./suno-library.js";
import type { LibraryAutomation } from "../core/types.js";

export async function openSunoAutomation(cdpUrl?: string): Promise<LibraryAutomation> {
  const browser = await connectToChrome(cdpUrl);
  const page = await findSunoPage(browser);
  return new SunoLibraryAutomation(page);
}
