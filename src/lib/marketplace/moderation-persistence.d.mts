import type {
  ModerationReportValues,
  ModerationReviewValues,
} from "./moderation-validation.mjs";

export function mapModerationReportForInsert(
  reporterId: string,
  values: ModerationReportValues,
): {
  reporter_id: string;
  target_type: ModerationReportValues["targetType"];
  target_id: string;
  reason: ModerationReportValues["reason"];
  details: string;
};

export function mapModerationReviewForUpdate(values: ModerationReviewValues): {
  status: ModerationReviewValues["decision"];
  action: ModerationReviewValues["action"];
  resolution_note: string;
};
