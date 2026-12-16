import test from 'node:test';
import assert from 'node:assert/strict';
import { validateSignInInput } from './validation.mjs';

test('sign-in rejects an invalid email or an empty password', () => {
  const result = validateSignInInput({ email: 'bad-address', password: '' });
  assert.equal(result.values, null);
  assert.deepEqual(Object.keys(result.errors).sort(), ['email', 'password']);
});

test('sign-in trims the email but preserves password characters', () => {
  const result = validateSignInInput({ email: ' alex@example.com ', password: ' pass phrase ' });
  assert.deepEqual(result.errors, {});
  assert.deepEqual(result.values, { email: 'alex@example.com', password: ' pass phrase ' });
});
