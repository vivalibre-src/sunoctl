import { execFile } from "node:child_process";
import { access } from "node:fs/promises";
import { constants } from "node:fs";
import { homedir } from "node:os";
import { promisify } from "node:util";
import { chromium, type Browser, type Page } from "playwright";
import { UserFacingError } from "../errors/user-facing-errors.js";

export const DEFAULT_CDP_URL = "http://127.0.0.1:9222";
const CHROME_APP_PATH = "/Applications/Google Chrome.app";
const execFileAsync = promisify(execFile);

export interface DoctorCheck {
  name: string;
  ok: boolean;
  message: string;
}

export async function connectToChrome(cdpUrl = DEFAULT_CDP_URL): Promise<Browser> {
  try {
    return await chromium.connectOverCDP(cdpUrl);
  } catch (error) {
    throw new UserFacingError(
      `Could not connect to Chrome at ${cdpUrl}.`,
      "Start Chrome with --remote-debugging-port=9222 and open Suno in that window."
    );
  }
}

export async function findSunoPage(browser: Browser): Promise<Page> {
  const pages = browser.contexts().flatMap((context) => context.pages());
  const sunoPage = pages.find((page) => page.url().includes("suno.com"));
  if (sunoPage) {
    return sunoPage;
  }

  const firstPage = pages[0];
  if (!firstPage) {
    throw new UserFacingError("No Chrome pages are available.", "Open Suno in the debug-enabled Chrome window.");
  }
  return firstPage;
}

export async function launchChromeWithRemoteDebugging(cdpUrl = DEFAULT_CDP_URL, launchUrl?: string): Promise<void> {
  if (process.platform !== "darwin") {
    throw new UserFacingError("Automatic Chrome startup is only supported on macOS.");
  }

  await execFileAsync("open", buildChromeRemoteDebuggingArgs(cdpUrl, launchUrl));
  await waitForChromeCdp(cdpUrl);
}

export function buildChromeRemoteDebuggingArgs(cdpUrl = DEFAULT_CDP_URL, launchUrl?: string): string[] {
  const port = remoteDebuggingPortFromUrl(cdpUrl);
  const args = ["-na", "Google Chrome"];
  if (launchUrl) {
    args.push(launchUrl);
  }
  args.push("--args", `--remote-debugging-port=${port}`, `--user-data-dir=${homedir()}/.sunoctl/chrome-profile`);
  return args;
}

export async function runDoctor(cdpUrl = DEFAULT_CDP_URL): Promise<DoctorCheck[]> {
  const checks: DoctorCheck[] = [];

  checks.push({
    name: "macOS",
    ok: process.platform === "darwin",
    message: process.platform === "darwin" ? "running on macOS" : `unsupported platform: ${process.platform}`
  });

  const majorVersion = Number(process.versions.node.split(".")[0]);
  checks.push({
    name: "Node.js",
    ok: majorVersion >= 22,
    message: `Node ${process.versions.node}`
  });

  try {
    await access(CHROME_APP_PATH, constants.R_OK);
    checks.push({ name: "Google Chrome", ok: true, message: CHROME_APP_PATH });
  } catch {
    checks.push({ name: "Google Chrome", ok: false, message: "not found in /Applications" });
  }

  checks.push(await checkChromeCdp(cdpUrl));

  return checks;
}

async function checkChromeCdp(cdpUrl: string): Promise<DoctorCheck> {
  try {
    const response = await fetch(`${cdpUrl}/json/version`, { signal: AbortSignal.timeout(2000) });
    return {
      name: "Chrome CDP",
      ok: response.ok,
      message: response.ok ? `reachable at ${cdpUrl}` : `HTTP ${response.status} from ${cdpUrl}`
    };
  } catch {
    return {
      name: "Chrome CDP",
      ok: false,
      message: `not reachable at ${cdpUrl}`
    };
  }
}

function remoteDebuggingPortFromUrl(cdpUrl: string): number {
  try {
    const url = new URL(cdpUrl);
    const port = Number(url.port || (url.protocol === "https:" ? 443 : 80));
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
      throw new Error("invalid port");
    }
    return port;
  } catch {
    throw new UserFacingError(`Invalid Chrome DevTools Protocol URL: ${cdpUrl}`);
  }
}

async function waitForChromeCdp(cdpUrl: string): Promise<void> {
  const deadline = Date.now() + 5000;
  while (Date.now() < deadline) {
    const check = await checkChromeCdp(cdpUrl);
    if (check.ok) {
      return;
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
}
