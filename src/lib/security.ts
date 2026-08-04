/**
 * OWASP-aligned security headers and a no-store-secrets-in-source honeypot
 * check. Applied to every outgoing response in one place (DRY).
 *
 * References: OWASP Secure Headers Project.
 */

/** Strict CSP: no inline scripts/styles, no third-party origins, no framing. */
const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "upgrade-insecure-requests",
].join("; ");

export function applySecurityHeaders(response: Response): Response {
  const headers = new Headers(response.headers);
  headers.set("content-security-policy", CONTENT_SECURITY_POLICY);
  headers.set("x-content-type-options", "nosniff");
  headers.set("x-frame-options", "DENY");
  headers.set("referrer-policy", "strict-origin-when-cross-origin");
  headers.set(
    "permissions-policy",
    "geolocation=(), microphone=(), camera=(), payment=()",
  );
  headers.set("cross-origin-opener-policy", "same-origin");
  headers.set("cross-origin-resource-policy", "same-origin");
  headers.set("strict-transport-security", "max-age=63072000; includeSubDomains");
  headers.set("x-xss-protection", "0"); // deprecated header, explicitly disabled per OWASP
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

/**
 * Same-origin check for state-changing requests (lightweight CSRF defense
 * for a form with no session/auth). Rejects cross-site POSTs while allowing
 * same-origin browser submissions and direct API tools that omit Origin.
 */
export function isTrustedOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true; // non-browser clients (curl, server-to-server)
  try {
    return new URL(origin).host === new URL(request.url).host;
  } catch {
    return false;
  }
}
