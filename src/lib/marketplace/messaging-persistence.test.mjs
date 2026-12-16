import test from 'node:test';
import assert from 'node:assert/strict';
import {
  mapConversationRecordForInsert,
  mapMessageRecordForInsert,
} from './messaging-persistence.mjs';

test('conversation mapping receives only the verified creator and one context id', () => {
  assert.deepEqual(mapConversationRecordForInsert('member-1', {
    proposalId: 'proposal-1',
    gigOrderId: null,
  }), {
    created_by: 'member-1',
    proposal_id: 'proposal-1',
    gig_order_id: null,
  });

  assert.deepEqual(mapConversationRecordForInsert('member-2', {
    proposalId: null,
    gigOrderId: 'order-1',
  }), {
    created_by: 'member-2',
    proposal_id: null,
    gig_order_id: 'order-1',
  });
});

test('message mapping uses the verified sender id and normalized body', () => {
  assert.deepEqual(mapMessageRecordForInsert('conversation-1', 'member-1', {
    body: 'The second revision is ready for your review.',
  }), {
    conversation_id: 'conversation-1',
    sender_id: 'member-1',
    body: 'The second revision is ready for your review.',
  });
});
