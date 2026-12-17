import test from 'node:test';
import assert from 'node:assert/strict';
import { validateJobInput, validateProposalInput } from './marketplace-validation.mjs';

test('job input trims text, uppercases currency, and parses a valid budget range', () => {
  const result = validateJobInput({
    title: '  Build a responsive storefront  ',
    description: '  We need a responsive storefront with product pages, cart, and checkout styling. ',
    category: '  Web Development ',
    budgetType: 'fixed',
    budgetMin: '1200',
    budgetMax: '2400',
    currency: 'usd',
    workplace: 'remote',
  });

  assert.deepEqual(result.errors, {});
  assert.deepEqual(result.values, {
    title: 'Build a responsive storefront',
    description: 'We need a responsive storefront with product pages, cart, and checkout styling.',
    category: 'Web Development',
    budgetType: 'fixed',
    budgetMin: 1200,
    budgetMax: 2400,
    currency: 'USD',
    workplace: 'remote',
  });
});

test('job input rejects an invalid budget range, currency, and workplace type', () => {
  const result = validateJobInput({
    title: 'Build a website',
    description: 'We need someone to create a clean and responsive business website.',
    category: 'Design',
    budgetType: 'fixed',
    budgetMin: '2500',
    budgetMax: '900',
    currency: 'US',
    workplace: 'anywhere',
  });

  assert.equal(result.values, null);
  assert.deepEqual(Object.keys(result.errors).sort(), ['budgetMax', 'currency', 'workplace']);
});

test('proposal input trims a complete proposal and converts budget and delivery days', () => {
  const result = validateProposalInput({
    coverLetter: '  I can build this storefront with a clean responsive interface, accessible components, and reusable page sections. ',
    proposedBudget: '1800',
    estimatedDays: '14',
  });

  assert.deepEqual(result.errors, {});
  assert.deepEqual(result.values, {
    coverLetter: 'I can build this storefront with a clean responsive interface, accessible components, and reusable page sections.',
    proposedBudget: 1800,
    estimatedDays: 14,
  });
});

test('proposal input rejects short cover letters, zero budgets, and fractional delivery days', () => {
  const result = validateProposalInput({
    coverLetter: 'I can do it.',
    proposedBudget: '0',
    estimatedDays: '2.5',
  });

  assert.equal(result.values, null);
  assert.deepEqual(Object.keys(result.errors).sort(), ['coverLetter', 'estimatedDays', 'proposedBudget']);
});
