const SECURITY_HEADERS = Object.freeze([
  Object.freeze({ key: 'X-Content-Type-Options', value: 'nosniff' }),
  Object.freeze({ key: 'X-Frame-Options', value: 'DENY' }),
  Object.freeze({ key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' }),
  Object.freeze({
    key: 'Permissions-Policy',
    value: 'camera=(), geolocation=(), microphone=()',
  }),
  Object.freeze({ key: 'Strict-Transport-Security', value: 'max-age=31536000' }),
]);

export function getSecurityHeaders() {
  return SECURITY_HEADERS.map(({ key, value }) => ({ key, value }));
}
