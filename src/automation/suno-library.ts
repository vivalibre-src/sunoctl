import type { Locator, Page } from "playwright-core";
import { selectors } from "./selectors.js";
import { buildEffectiveTerms, classifyStatusText } from "../core/classifier.js";
import { parseVisibleDate } from "../core/dates.js";
import type { ActionResult, EffectiveTerms, LibraryAutomation, SongCandidate } from "../core/types.js";

interface DiscoverOptions {
  maxRows?: number;
  idleScrollPasses?: number;
  terms?: EffectiveTerms;
  runDate?: Date;
}

export class SunoLibraryAutomation implements LibraryAutomation {
  constructor(private readonly page: Page) {}

  async discoverSongs(options: DiscoverOptions = {}): Promise<SongCandidate[]> {
    await this.page.waitForLoadState("domcontentloaded");
    await this.page.waitForTimeout(250);

    const maxRows = options.maxRows ?? 1000;
    const idleScrollPasses = options.idleScrollPasses ?? 2;
    const terms = options.terms ?? buildEffectiveTerms();
    const runDate = options.runDate ?? new Date();
    const songs = new Map<string, SongCandidate>();
    let idlePasses = 0;

    while (songs.size < maxRows && idlePasses < idleScrollPasses) {
      const before = songs.size;
      for (const song of await this.readVisibleSongs(terms, runDate)) {
        if (songs.size >= maxRows) {
          break;
        }
        songs.set(song.id, song);
      }

      if (songs.size === before) {
        idlePasses += 1;
      } else {
        idlePasses = 0;
      }

      if (songs.size >= maxRows || idlePasses >= idleScrollPasses) {
        break;
      }
      await this.page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
      await this.page.waitForTimeout(350);
    }

    return [...songs.values()];
  }

  private async readVisibleSongs(terms: EffectiveTerms, runDate: Date): Promise<SongCandidate[]> {
    const rowSelector = selectors.songRow.join(", ");
    const rows = this.page.locator(rowSelector);
    const count = await rows.count();
    const songs: SongCandidate[] = [];

    for (let index = 0; index < count; index += 1) {
      const row = rows.nth(index);
      const title = await this.readTitle(row, index);
      const url = await this.readUrl(row);
      const statusText = await this.readStatusText(row);
      const dateText = await this.readDateText(row);
      const parsedDate = parseVisibleDate(dateText, runDate);
      const classification = classifyStatusText(statusText, terms);
      const identityMetadata = [title, dateText, statusText].filter(Boolean).join("|");
      songs.push({
        id: (await row.getAttribute("data-sunoctl-id")) ?? url ?? identityMetadata,
        title,
        url,
        identityMetadata,
        statusText,
        dateText,
        createdAt: parsedDate?.toISOString(),
        hasStatusElement: statusText !== undefined,
        matchedTrashTerms: classification.matchedTrashTerms,
        matchedProtectTerms: classification.matchedProtectTerms,
        publicationStatus: classification.publicationStatus,
        reason: classification.reason
      });
    }

    return songs;
  }

  async moveToTrash(song: SongCandidate): Promise<ActionResult> {
    const row = await this.findRow(song);
    if (!row) {
      return {
        action: { action: "move-to-trash", song },
        status: "failed",
        message: "song row was not found"
      };
    }

    try {
      const menu = await firstVisible(row, selectors.moreMenu);
      await menu.click({ timeout: 2000 });
      const trashAction = await firstVisible(this.page.locator("body"), selectors.trashAction);
      await trashAction.click({ timeout: 2000 });
      const confirm = await optionalFirstVisible(this.page.locator("body"), selectors.confirmTrash);
      if (confirm) {
        await confirm.click({ timeout: 2000 });
      }
      return {
        action: { action: "move-to-trash", song },
        status: "success",
        message: "moved to Trash"
      };
    } catch (error) {
      return {
        action: { action: "move-to-trash", song },
        status: "failed",
        message: error instanceof Error ? error.message : "unknown UI failure"
      };
    }
  }

  async verifyMovedToTrash(song: SongCandidate): Promise<boolean> {
    await this.page.waitForTimeout(150);
    const row = await this.findRow(song);
    if (!row) {
      return true;
    }
    const marker = await optionalFirstVisible(row, selectors.trashedMarker);
    return marker !== undefined;
  }

  async close(): Promise<void> {
    // This tool attaches to a user-owned Chrome session; cleanup must not close Chrome.
  }

  private async readTitle(row: Locator, index: number): Promise<string> {
    const title = await optionalFirstVisible(row, selectors.title);
    const text = title ? await title.textContent() : await row.textContent();
    const normalized = text?.replace(/\s+/g, " ").trim();
    return normalized || `Untitled ${index + 1}`;
  }

  private async readUrl(row: Locator): Promise<string | undefined> {
    const link = row.locator("a[href]").first();
    if ((await link.count()) === 0) {
      return undefined;
    }
    return (await link.getAttribute("href")) ?? undefined;
  }

  private async readStatusText(row: Locator): Promise<string | undefined> {
    const status = await optionalFirstVisible(row, selectors.statusText);
    return normalizeVisibleText(status ? await status.textContent() : undefined);
  }

  private async readDateText(row: Locator): Promise<string | undefined> {
    const date = await optionalFirstVisible(row, selectors.dateText);
    return normalizeVisibleText(date ? await date.textContent() : undefined);
  }

  private async findRow(song: SongCandidate): Promise<Locator | undefined> {
    const rowSelector = selectors.songRow.join(", ");
    if (song.id.includes(":")) {
      const title = song.title.replace(/["\\]/g, "\\$&");
      const byTitle = this.page.locator(rowSelector).filter({ hasText: title }).first();
      return (await byTitle.count()) > 0 ? byTitle : undefined;
    }

    const byId = this.page.locator(`[data-sunoctl-id="${song.id.replace(/["\\]/g, "\\$&")}"]`).first();
    if ((await byId.count()) > 0) {
      return byId;
    }
    if (song.url) {
      const byUrl = this.page.locator(`${rowSelector}:has(a[href="${song.url.replace(/["\\]/g, "\\$&")}"])`).first();
      if ((await byUrl.count()) > 0) {
        return byUrl;
      }
    }
    return undefined;
  }
}

async function firstVisible(root: Locator, selectorList: readonly string[]): Promise<Locator> {
  const locator = await optionalFirstVisible(root, selectorList);
  if (!locator) {
    throw new Error(`none of these selectors were visible: ${selectorList.join(", ")}`);
  }
  return locator;
}

async function optionalFirstVisible(root: Locator, selectorList: readonly string[]): Promise<Locator | undefined> {
  for (const selector of selectorList) {
    const locator = root.locator(selector).first();
    if ((await locator.count()) > 0 && (await locator.isVisible().catch(() => false))) {
      return locator;
    }
  }
  return undefined;
}

function normalizeVisibleText(value: string | undefined | null): string | undefined {
  const normalized = value?.replace(/\s+/g, " ").trim();
  return normalized ? normalized : undefined;
}
