export interface SecurityHeader {
  key: string;
  value: string;
}

/**
 * Returns deterministic, non-duplicated HTTP security headers for all app routes.
 * HSTS intentionally omits includeSubDomains and preload until all DNS hosts
 * and HTTPS readiness have been explicitly verified.
 */
export function getSecurityHeaders(): SecurityHeader[];
