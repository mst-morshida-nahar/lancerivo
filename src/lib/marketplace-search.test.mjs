import test from 'node:test';
import assert from 'node:assert/strict';
import { buildMarketplaceSearchUrl, normalizeSearchQuery } from './marketplace-search.mjs';

test('normalizes whitespace in a marketplace search query', () => {
  assert.equal(normalizeSearchQuery('  React   Developer\n  '), 'React Developer');
});

test('builds a query URL for a selected marketplace surface', () => {
  assert.equal(buildMarketplaceSearchUrl('jobs', 'UI/UX designer'), '/jobs?q=UI%2FUX%20designer');
});

test('does not add an empty query parameter for blank input', () => {
  assert.equal(buildMarketplaceSearchUrl('gigs', '   '), '/gigs');
});

test('rejects unsupported marketplace surfaces', () => {
  assert.throws(() => buildMarketplaceSearchUrl('profiles', 'designer'), {
    name: 'TypeError',
    message: 'Marketplace surface must be "jobs" or "gigs".',
  });
});
