import type {
  ModerationReportValues,
  ModerationReviewValues,
} from "./moderation-validation.mjs";

export function mapModerationReportForInsert(reporterId: string, values: ModerationReportValues): {
  reporter_id: string;
  target_type: string;
  target_id: string;
  reason: string;
  details: string;
};

export function mapModerationReviewForUpdate(values: ModerationReviewValues): {
  status: "reviewing" | "resolved" | "dismissed";
  action: "none" | "hide_target";
  resolution_note: string;
};
