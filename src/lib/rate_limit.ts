/**
 * In-memory fixed-window rate limiter (OWASP: resource consumption limits).
 *
 * A single process, in-memory Map is intentional here: this app runs as one
 * Deno process with no shared state backend, and the contact form is the
 * only endpoint that needs throttling. Swap for a durable store (KV, Redis)
 * if the app is ever scaled horizontally.
 */

interface Window {
  count: number;
  resetAt: number;
}

export function createRateLimiter(windowMs: number, maxRequests: number) {
  const windows = new Map<string, Window>();

  /** Returns { allowed, retryAfterSeconds }. Mutates internal state. */
  return function check(key: string): { allowed: boolean; retryAfterSeconds: number } {
    const now = Date.now();
    const existing = windows.get(key);

    if (!existing || existing.resetAt <= now) {
      windows.set(key, { count: 1, resetAt: now + windowMs });
      return { allowed: true, retryAfterSeconds: 0 };
    }

    if (existing.count < maxRequests) {
      existing.count += 1;
      return { allowed: true, retryAfterSeconds: 0 };
    }

    return { allowed: false, retryAfterSeconds: Math.ceil((existing.resetAt - now) / 1000) };
  };
}

/** Best-effort client identifier for rate limiting behind a proxy or not. */
export function clientKey(request: Request, connInfoAddr?: string): string {
  const forwardedFor = request.headers.get("x-forwarded-for");
  if (forwardedFor) return forwardedFor.split(",")[0].trim();
  return connInfoAddr ?? "unknown";
}
