import test from 'node:test';
import assert from 'node:assert/strict';
import {
  mapModerationReportForInsert,
  mapModerationReviewForUpdate,
} from './moderation-persistence.mjs';

test('report mapping derives reporter identity from the authenticated server claim', () => {
  assert.deepEqual(mapModerationReportForInsert('member-1', {
    targetType: 'job',
    targetId: 'job-1',
    reason: 'scam',
    details: 'The client is asking for an off-platform payment before sharing the project brief.',
  }), {
    reporter_id: 'member-1',
    target_type: 'job',
    target_id: 'job-1',
    reason: 'scam',
    details: 'The client is asking for an off-platform payment before sharing the project brief.',
  });
});

test('admin review mapping contains only the selected decision and resolution note', () => {
  assert.deepEqual(mapModerationReviewForUpdate({
    decision: 'resolved',
    action: 'hide_target',
    resolutionNote: 'The listing was reviewed and removed from public discovery.',
  }), {
    status: 'resolved',
    action: 'hide_target',
    resolution_note: 'The listing was reviewed and removed from public discovery.',
  });
});
