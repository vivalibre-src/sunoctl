import { test, expect } from "@playwright/test";
import { SunoLibraryAutomation } from "../../src/automation/suno-library.js";
import { buildEffectiveTerms } from "../../src/core/classifier.js";
import { planNonPublishedClean } from "../../src/core/planner.js";

test("discovers, classifies, and trashes fixture songs", async ({ page }) => {
  await page.goto("http://127.0.0.1:4173/library.html");
  const automation = new SunoLibraryAutomation(page);
  const terms = buildEffectiveTerms();

  const songs = await automation.discoverSongs({ terms, runDate: new Date("2026-05-24T12:00:00-07:00") });
  const plan = planNonPublishedClean(songs, { effectiveTerms: terms, runTimestamp: "2026-05-24T19:00:00.000Z" });

  expect(songs.map((song) => song.publicationStatus)).toEqual([
    "published",
    "non-published",
    "non-published",
    "uncertain",
    "uncertain",
    "non-published",
    "non-published"
  ]);
  expect(plan.actions.map((action) => action.song.id)).toEqual(["lazy-1", "private-1", "draft-1"]);
  expect(plan.skipped.map((skip) => skip.song.id)).toContain("undated-1");

  const result = await automation.moveToTrash(plan.actions.find((action) => action.song.id === "private-1")!.song);
  expect(result.status).toBe("success");
  await expect(page.locator("[data-sunoctl-id='private-1']")).toHaveAttribute("data-sunoctl-trashed", "true");
  expect(await automation.verifyMovedToTrash(plan.actions.find((action) => action.song.id === "private-1")!.song)).toBe(true);
});
