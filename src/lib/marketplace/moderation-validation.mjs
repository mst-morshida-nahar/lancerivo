const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const TARGET_TYPES = new Set(['job', 'gig', 'profile']);
const REPORT_REASONS = new Set(['scam', 'spam', 'harassment', 'misleading', 'inappropriate', 'other']);
const REVIEW_DECISIONS = new Set(['reviewing', 'resolved', 'dismissed']);
const REVIEW_ACTIONS = new Set(['none', 'hide_target']);

function textValue(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function result(values, errors) {
  return { values: Object.keys(errors).length === 0 ? values : null, errors };
}

export function isActiveModerationStatus(value) {
  return value === 'open' || value === 'reviewing';
}

export function validateModerationReportInput(input = {}) {
  const targetType = textValue(input.targetType).toLowerCase();
  const targetId = textValue(input.targetId);
  const reason = textValue(input.reason).toLowerCase();
  const details = textValue(input.details);
  const errors = {};

  if (!TARGET_TYPES.has(targetType)) errors.targetType = 'Choose a job, gig, or profile to report.';
  if (!UUID_PATTERN.test(targetId)) errors.targetId = 'Choose a valid marketplace item.';
  if (!REPORT_REASONS.has(reason)) errors.reason = 'Choose a valid report reason.';
  if (details.length < 30 || details.length > 2000) {
    errors.details = 'Add 30 to 2,000 characters explaining the concern.';
  }

  return result({ targetType, targetId, reason, details }, errors);
}

export function validateModerationReviewInput(input = {}) {
  const decision = textValue(input.decision).toLowerCase();
  const action = textValue(input.action).toLowerCase();
  const resolutionNote = textValue(input.resolutionNote);
  const errors = {};

  if (!REVIEW_DECISIONS.has(decision)) {
    errors.decision = 'Choose reviewing, resolved, or dismissed.';
  }
  if (!REVIEW_ACTIONS.has(action)) {
    errors.action = 'Choose no listing action or hide the reported item.';
  }
  if (action === 'hide_target' && decision !== 'resolved') {
    errors.action = 'Hide the reported item only when resolving the report.';
  }
  if (resolutionNote.length < 10 || resolutionNote.length > 1000) {
    errors.resolutionNote = 'Write a resolution note between 10 and 1,000 characters.';
  }

  return result({ decision, action, resolutionNote }, errors);
}
