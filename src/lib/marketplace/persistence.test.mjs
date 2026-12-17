import test from 'node:test';
import assert from 'node:assert/strict';
import { mapJobRecordForInsert, mapProposalRecordForInsert } from './persistence.mjs';

test('job insert mapping uses PostgreSQL snake_case columns and server-owned client identity', () => {
  const result = mapJobRecordForInsert('client-123', {
    title: 'Build a responsive storefront',
    description: 'We need a responsive storefront with product pages, cart, and checkout styling.',
    category: 'Web Development',
    budgetType: 'fixed',
    budgetMin: 1200,
    budgetMax: 2400,
    currency: 'USD',
    workplace: 'remote',
  });

  assert.deepEqual(result, {
    client_id: 'client-123',
    title: 'Build a responsive storefront',
    description: 'We need a responsive storefront with product pages, cart, and checkout styling.',
    category: 'Web Development',
    budget_type: 'fixed',
    budget_min: 1200,
    budget_max: 2400,
    currency: 'USD',
    workplace: 'remote',
  });
});

test('proposal insert mapping uses PostgreSQL snake_case and server-owned participant identities', () => {
  const result = mapProposalRecordForInsert('job-123', 'freelancer-456', {
    coverLetter: 'I can build this storefront with a clean responsive interface, accessible components, and reusable page sections.',
    proposedBudget: 1800,
    estimatedDays: 14,
  });

  assert.deepEqual(result, {
    job_id: 'job-123',
    freelancer_id: 'freelancer-456',
    cover_letter: 'I can build this storefront with a clean responsive interface, accessible components, and reusable page sections.',
    proposed_budget: 1800,
    estimated_days: 14,
  });
});
