import test from 'node:test';
import assert from 'node:assert/strict';
import {
  validateModerationReportInput,
  validateModerationReviewInput,
} from './moderation-validation.mjs';

const targetId = '8f7c120a-1c8b-4db9-b09f-e8c2dba41ad2';

test('report validation normalizes a job report and trims its details', () => {
  const result = validateModerationReportInput({
    targetType: ' job ',
    targetId,
    reason: ' scam ',
    details: '  The client is asking for an off-platform payment before sharing the project brief.  ',
  });

  assert.deepEqual(result.errors, {});
  assert.deepEqual(result.values, {
    targetType: 'job',
    targetId,
    reason: 'scam',
    details: 'The client is asking for an off-platform payment before sharing the project brief.',
  });
});

test('report validation accepts gig and profile targets with an allowed reason', () => {
  for (const targetType of ['gig', 'profile']) {
    const result = validateModerationReportInput({
      targetType,
      targetId,
      reason: 'spam',
      details: 'This listing repeatedly advertises unrelated links and promotional content.',
    });
    assert.deepEqual(result.errors, {});
    assert.equal(result.values.targetType, targetType);
  }
});

test('report validation rejects unknown targets, malformed IDs, reasons, and oversized details', () => {
  const result = validateModerationReportInput({
    targetType: 'conversation',
    targetId: 'not-a-uuid',
    reason: 'fraudulent',
    details: 'x'.repeat(2001),
  });

  assert.equal(result.values, null);
  assert.deepEqual(Object.keys(result.errors).sort(), ['details', 'reason', 'targetId', 'targetType']);
});

test('report validation rejects very short evidence details', () => {
  const result = validateModerationReportInput({
    targetType: 'job',
    targetId,
    reason: 'other',
    details: 'Looks odd.',
  });

  assert.equal(result.values, null);
  assert.deepEqual(Object.keys(result.errors), ['details']);
});

test('moderation review accepts a valid admin resolution and hide action', () => {
  const result = validateModerationReviewInput({
    decision: 'resolved',
    action: 'hide_target',
    resolutionNote: 'The listing was reviewed and removed from public discovery.',
  });

  assert.deepEqual(result.errors, {});
  assert.deepEqual(result.values, {
    decision: 'resolved',
    action: 'hide_target',
    resolutionNote: 'The listing was reviewed and removed from public discovery.',
  });
});

test('moderation review accepts dismissal without changing the target', () => {
  const result = validateModerationReviewInput({
    decision: 'dismissed',
    action: 'none',
    resolutionNote: 'The report did not include enough evidence to support a violation.',
  });

  assert.deepEqual(result.errors, {});
  assert.equal(result.values.action, 'none');
});

test('moderation review rejects unsupported actions and incomplete notes', () => {
  const result = validateModerationReviewInput({
    decision: 'deleted',
    action: 'delete_account',
    resolutionNote: 'No.',
  });

  assert.equal(result.values, null);
  assert.deepEqual(Object.keys(result.errors).sort(), ['action', 'decision', 'resolutionNote']);
});

test('active moderation status guard accepts only open and reviewing reports', async () => {
  const { isActiveModerationStatus } = await import('./moderation-validation.mjs');

  assert.equal(isActiveModerationStatus('open'), true);
  assert.equal(isActiveModerationStatus('reviewing'), true);
  assert.equal(isActiveModerationStatus('resolved'), false);
  assert.equal(isActiveModerationStatus('dismissed'), false);
  assert.equal(isActiveModerationStatus('unexpected'), false);
});
