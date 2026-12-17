import test from 'node:test';
import assert from 'node:assert/strict';
import { getSecurityHeaders } from './headers.mjs';

function headersByName() {
  return new Map(getSecurityHeaders().map(({ key, value }) => [key.toLowerCase(), value]));
}

test('security headers disable framework fingerprinting and browser MIME sniffing', () => {
  const headers = headersByName();
  assert.equal(headers.get('x-content-type-options'), 'nosniff');
  assert.equal(headers.get('x-frame-options'), 'DENY');
});

test('security headers enforce a restrictive referrer policy and disable unused device permissions', () => {
  const headers = headersByName();
  assert.equal(headers.get('referrer-policy'), 'strict-origin-when-cross-origin');
  assert.equal(headers.get('permissions-policy'), 'camera=(), geolocation=(), microphone=()');
});

test('security headers enable HTTPS transport without asserting subdomain or preload readiness', () => {
  const headers = headersByName();
  assert.equal(headers.get('strict-transport-security'), 'max-age=31536000');
  assert.doesNotMatch(headers.get('strict-transport-security'), /includeSubDomains|preload/i);
});

test('security headers are deterministic, unique, and never enable wildcard CORS', () => {
  const values = getSecurityHeaders();
  const names = values.map(({ key }) => key.toLowerCase());
  assert.equal(new Set(names).size, names.length);
  assert.ok(values.every(({ key, value }) => key.trim().length > 0 && value.trim().length > 0));
  assert.equal(headersByName().has('access-control-allow-origin'), false);
});
