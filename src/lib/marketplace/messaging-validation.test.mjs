import test from 'node:test';
import assert from 'node:assert/strict';
import {
  validateConversationContextInput,
  validateMessageInput,
} from './messaging-validation.mjs';

const proposalId = '123e4567-e89b-42d3-a456-426614174000';
const orderId = '123e4567-e89b-42d3-a456-426614174001';

test('conversation context accepts exactly one proposal or gig order reference', () => {
  assert.deepEqual(validateConversationContextInput({ proposalId }).values, {
    proposalId,
    gigOrderId: null,
  });
  assert.deepEqual(validateConversationContextInput({ gigOrderId: orderId }).values, {
    proposalId: null,
    gigOrderId: orderId,
  });
});

test('conversation context rejects missing, malformed, or ambiguous context', () => {
  assert.equal(validateConversationContextInput({}).values, null);
  assert.equal(validateConversationContextInput({ proposalId: 'not-a-uuid' }).values, null);
  assert.equal(validateConversationContextInput({ proposalId, gigOrderId: orderId }).values, null);
  assert.equal(validateConversationContextInput({ proposalId, gigOrderId: 'bad-id' }).values, null);
});

test('message validation trims message text and keeps a valid body', () => {
  const result = validateMessageInput({ body: '  Can you confirm whether the mobile navigation should collapse into a menu?  ' });
  assert.deepEqual(result.errors, {});
  assert.deepEqual(result.values, {
    body: 'Can you confirm whether the mobile navigation should collapse into a menu?',
  });
});

test('message validation rejects blank text and bodies above 4,000 characters', () => {
  assert.equal(validateMessageInput({ body: '   ' }).values, null);
  assert.equal(validateMessageInput({ body: 'x'.repeat(4001) }).values, null);
});
