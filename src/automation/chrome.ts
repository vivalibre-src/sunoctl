import { execFile } from "node:child_process";
import { access } from "node:fs/promises";
import { constants } from "node:fs";
import { homedir } from "node:os";
import { promisify } from "node:util";
import { chromium, type Browser, type Page } from "playwright-core";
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
  const sunoPage = pages.find((page) => isSunoUrl(page.url()));
  if (sunoPage) {
    return sunoPage;
  }

  throw new UserFacingError(
    "No Suno page is open in the debug-enabled Chrome session.",
    "Open https://suno.com in the debug-enabled Chrome window and sign in before running sunoctl."
  );
}

export function isSunoUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.hostname === "suno.com" || url.hostname.endsWith(".suno.com");
  } catch {
    return false;
  }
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
    name: "Platform",
    ok: process.platform === "darwin" || process.platform === "linux",
    message:
      process.platform === "darwin"
        ? "running on macOS"
        : process.platform === "linux"
          ? "running on Linux; start Chrome or Chromium manually with remote debugging"
          : `unsupported platform: ${process.platform}`
  });

  const majorVersion = Number(process.versions.node.split(".")[0]);
  checks.push({
    name: "Node.js",
    ok: majorVersion >= 22,
    message: `Node ${process.versions.node}`
  });

  if (process.platform === "darwin") {
    try {
      await access(CHROME_APP_PATH, constants.R_OK);
      checks.push({ name: "Chrome auto-start", ok: true, message: CHROME_APP_PATH });
    } catch {
      checks.push({ name: "Chrome auto-start", ok: false, message: "Google Chrome not found in /Applications" });
    }
  } else {
    checks.push({
      name: "Chrome auto-start",
      ok: true,
      message: "not available on this platform; use manual Chrome or Chromium startup"
    });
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
