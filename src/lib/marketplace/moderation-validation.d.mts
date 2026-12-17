export type ActiveModerationStatus = "open" | "reviewing";
export function isActiveModerationStatus(value: string): value is ActiveModerationStatus;

export interface ModerationValidationResult<T> {
  values: T | null;
  errors: Record<string, string>;
}

export interface ModerationReportValues {
  targetType: "job" | "gig" | "profile";
  targetId: string;
  reason: "scam" | "spam" | "harassment" | "misleading" | "inappropriate" | "other";
  details: string;
}

export interface ModerationReviewValues {
  decision: "reviewing" | "resolved" | "dismissed";
  action: "none" | "hide_target";
  resolutionNote: string;
}

export function validateModerationReportInput(input?: Record<string, unknown>): ModerationValidationResult<ModerationReportValues>;
export function validateModerationReviewInput(input?: Record<string, unknown>): ModerationValidationResult<ModerationReviewValues>;
