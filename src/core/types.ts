export type PublicationStatus = "published" | "non-published" | "uncertain" | "conflict";
export type SkipKind = "protected" | "unknown" | "limit" | "missing-date";
export type PlanErrorKind = "classification-conflict" | "ui-broken";

export interface EffectiveTerms {
  trashTerms: string[];
  protectTerms: string[];
}

export interface SongCandidate {
  id: string;
  title: string;
  url?: string;
  identityMetadata?: string;
  statusText?: string;
  dateText?: string;
  createdAt?: string;
  hasStatusElement: boolean;
  matchedTrashTerms: string[];
  matchedProtectTerms: string[];
  publicationStatus: PublicationStatus;
  reason: string;
}

export interface PlannedAction {
  action: "move-to-trash";
  song: SongCandidate;
}

export interface SkippedCandidate {
  song: SongCandidate;
  kind: SkipKind;
  reason: string;
}

export interface PlanError {
  kind: PlanErrorKind;
  message: string;
  song?: SongCandidate;
  suggestions: string[];
}

export interface CleanPlan {
  candidates: SongCandidate[];
  actions: PlannedAction[];
  skipped: SkippedCandidate[];
  errors: PlanError[];
  effectiveTerms: EffectiveTerms;
  limit?: number;
  runTimestamp: string;
}

export interface ActionResult {
  action: PlannedAction;
  status: "success" | "failed" | "skipped";
  message: string;
}

export interface RunSummary {
  mode: "dry-run" | "execute";
  candidateCount: number;
  plannedCount: number;
  skippedCount: number;
  errorCount: number;
  attemptedCount: number;
  successCount: number;
  failureCount: number;
}

export interface LibraryAutomation {
  discoverSongs(options?: { maxRows?: number; idleScrollPasses?: number; terms?: EffectiveTerms; runDate?: Date }): Promise<SongCandidate[]>;
  moveToTrash(song: SongCandidate): Promise<ActionResult>;
  verifyMovedToTrash(song: SongCandidate): Promise<boolean>;
  close(): Promise<void>;
}
