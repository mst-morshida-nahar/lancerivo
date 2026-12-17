import test from 'node:test';
import assert from 'node:assert/strict';
import { isGigOrderStatus } from './gigs-validation.mjs';

test('only supported gig order status values pass the runtime type guard', () => {
  for (const status of [
    'requested',
    'accepted',
    'in_progress',
    'delivered',
    'revision_requested',
    'completed',
    'cancelled',
  ]) {
    assert.equal(isGigOrderStatus(status), true);
  }

  assert.equal(isGigOrderStatus('admin_approved'), false);
  assert.equal(isGigOrderStatus(''), false);
  assert.equal(isGigOrderStatus(null), false);
  assert.equal(isGigOrderStatus(42), false);
});
