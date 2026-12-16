const MARKETPLACE_SURFACES = new Set(['jobs', 'gigs']);

export function normalizeSearchQuery(value) {
  if (typeof value !== 'string') return '';
  return value.trim().replace(/\s+/g, ' ');
}

export function buildMarketplaceSearchUrl(surface, query) {
  if (!MARKETPLACE_SURFACES.has(surface)) {
    throw new TypeError('Marketplace surface must be "jobs" or "gigs".');
  }

  const normalizedQuery = normalizeSearchQuery(query);
  return normalizedQuery
    ? '/' + surface + '?q=' + encodeURIComponent(normalizedQuery)
    : '/' + surface;
}
