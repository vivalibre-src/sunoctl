import { describe, expect, it } from "vitest";
import { buildChromeRemoteDebuggingArgs, isSunoUrl } from "../../src/automation/chrome.js";

describe("buildChromeRemoteDebuggingArgs", () => {
  it("opens an optional URL before Chrome remote debugging args", () => {
    expect(buildChromeRemoteDebuggingArgs("http://127.0.0.1:9333", "https://suno.com")).toEqual([
      "-na",
      "Google Chrome",
      "https://suno.com",
      "--args",
      "--remote-debugging-port=9333",
      expect.stringMatching(/^--user-data-dir=.*\/\.sunoctl\/chrome-profile$/)
    ]);
  });
});

describe("isSunoUrl", () => {
  it("accepts Suno hostnames", () => {
    expect(isSunoUrl("https://suno.com/library")).toBe(true);
    expect(isSunoUrl("https://app.suno.com/create")).toBe(true);
  });

  it("rejects lookalike or invalid URLs", () => {
    expect(isSunoUrl("https://evil.example/?next=suno.com")).toBe(false);
    expect(isSunoUrl("https://suno.com.example/library")).toBe(false);
    expect(isSunoUrl("not a url")).toBe(false);
  });
});
