import test from 'node:test';
import assert from 'node:assert/strict';
import { validateSignUpInput, validateProfileInput } from './validation.mjs';

test('signup accepts both marketplace account roles and trims identity fields', () => {
  const result = validateSignUpInput({
    fullName: '  Alex Morgan  ',
    email: '  alex@example.com ',
    password: '  secure-pass-123  ',
    accountType: 'both',
  });

  assert.deepEqual(result.errors, {});
  assert.deepEqual(result.values, {
    fullName: 'Alex Morgan',
    email: 'alex@example.com',
    password: '  secure-pass-123  ',
    accountType: 'both',
  });
});

test('signup rejects malformed email, a short password, and an unsupported account type', () => {
  const result = validateSignUpInput({
    fullName: 'Alex',
    email: 'not-an-email',
    password: 'short',
    accountType: 'admin',
  });

  assert.equal(result.values, null);
  assert.deepEqual(Object.keys(result.errors).sort(), ['accountType', 'email', 'password']);
});

test('profile normalization lowercases handles and parses a comma-separated skills list', () => {
  const result = validateProfileInput({
    displayName: '  Alex Morgan ',
    handle: ' Alex-Morgan_7 ',
    headline: ' Product designer ',
    countryCode: 'us',
    bio: '  I design clear digital products.  ',
    skills: ' Figma, Product Design, UX Research, Figma ',
    portfolioUrl: 'https://alex.example.com',
  });

  assert.deepEqual(result.errors, {});
  assert.deepEqual(result.values, {
    displayName: 'Alex Morgan',
    handle: 'alex-morgan_7',
    headline: 'Product designer',
    countryCode: 'US',
    bio: 'I design clear digital products.',
    skills: ['Figma', 'Product Design', 'UX Research'],
    portfolioUrl: 'https://alex.example.com',
  });
});

test('profile validation rejects an unsafe handle, malformed country code, and non-HTTP portfolio URL', () => {
  const result = validateProfileInput({
    displayName: 'Alex',
    handle: '-bad-handle-',
    headline: '',
    countryCode: 'USA',
    bio: 'Short bio',
    skills: 'Design',
    portfolioUrl: 'javascript:alert(1)',
  });

  assert.equal(result.values, null);
  assert.deepEqual(Object.keys(result.errors).sort(), ['countryCode', 'handle', 'portfolioUrl']);
});
