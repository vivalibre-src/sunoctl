import { describe, expect, it } from "vitest";
import { parseVisibleDate } from "../../src/core/dates.js";

describe("parseVisibleDate", () => {
  const now = new Date("2026-05-24T12:00:00-07:00");

  it("parses absolute visible dates", () => {
    const parsed = parseVisibleDate("May 1, 2026", now);
    expect(parsed?.getFullYear()).toBe(2026);
    expect(parsed?.getMonth()).toBe(4);
    expect(parsed?.getDate()).toBe(1);
  });

  it("parses relative visible dates using local run time", () => {
    expect(parseVisibleDate("2 days ago", now)?.toISOString()).toBe("2026-05-22T19:00:00.000Z");
  });
});
