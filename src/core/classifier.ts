import type { EffectiveTerms, PublicationStatus } from "./types.js";

export const DEFAULT_TRASH_TERMS = ["private", "draft", "unpublished"] as const;
export const DEFAULT_PROTECT_TERMS = ["published", "public"] as const;

export interface BuildTermsOptions {
  trashTerms?: string[];
  protectTerms?: string[];
  disabledTrashTerms?: string[];
  disabledProtectTerms?: string[];
}

export interface ClassificationResult {
  publicationStatus: PublicationStatus;
  matchedTrashTerms: string[];
  matchedProtectTerms: string[];
  reason: string;
}

export function buildEffectiveTerms(options: BuildTermsOptions = {}): EffectiveTerms {
  return {
    trashTerms: mergeTerms(DEFAULT_TRASH_TERMS, options.trashTerms, options.disabledTrashTerms),
    protectTerms: mergeTerms(DEFAULT_PROTECT_TERMS, options.protectTerms, options.disabledProtectTerms)
  };
}

export function classifyStatusText(statusText: string | undefined, terms: EffectiveTerms): ClassificationResult {
  const matchedTrashTerms = matchTerms(statusText, terms.trashTerms);
  const matchedProtectTerms = matchTerms(statusText, terms.protectTerms);

  if (!statusText?.trim()) {
    return {
      publicationStatus: "uncertain",
      matchedTrashTerms,
      matchedProtectTerms,
      reason: "no status/badge text was found"
    };
  }

  if (matchedTrashTerms.length > 0 && matchedProtectTerms.length > 0) {
    return {
      publicationStatus: "conflict",
      matchedTrashTerms,
      matchedProtectTerms,
      reason: "status text matched both trash and protect terms"
    };
  }

  if (matchedTrashTerms.length > 0) {
    return {
      publicationStatus: "non-published",
      matchedTrashTerms,
      matchedProtectTerms,
      reason: `matched trash term: ${matchedTrashTerms.join(", ")}`
    };
  }

  if (matchedProtectTerms.length > 0) {
    return {
      publicationStatus: "published",
      matchedTrashTerms,
      matchedProtectTerms,
      reason: `matched protect term: ${matchedProtectTerms.join(", ")}`
    };
  }

  return {
    publicationStatus: "uncertain",
    matchedTrashTerms,
    matchedProtectTerms,
    reason: "status text matched neither trash nor protect terms"
  };
}

export function normalizeTerm(term: string): string {
  return normalizeText(term);
}

function mergeTerms(defaults: readonly string[], additions: string[] = [], disabled: string[] = []): string[] {
  const disabledSet = new Set(disabled.map(normalizeTerm).filter(Boolean));
  const terms = [...defaults, ...additions]
    .map(normalizeTerm)
    .filter((term) => term.length > 0 && !disabledSet.has(term));
  return [...new Set(terms)].sort();
}

function matchTerms(text: string | undefined, terms: string[]): string[] {
  if (!text) {
    return [];
  }

  const normalizedText = ` ${normalizeText(text)} `;
  return terms.filter((term) => normalizedText.includes(` ${normalizeTerm(term)} `));
}

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}
