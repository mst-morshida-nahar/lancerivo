export function mapModerationReportForInsert(reporterId, values) {
  return {
    reporter_id: reporterId,
    target_type: values.targetType,
    target_id: values.targetId,
    reason: values.reason,
    details: values.details,
  };
}

export function mapModerationReviewForUpdate(values) {
  return {
    status: values.decision,
    action: values.action,
    resolution_note: values.resolutionNote,
  };
}
