/**
 * Structured request logging to stderr (stdout stays free for piping data).
 * OWASP A09 (Security Logging & Monitoring): log method, path, status,
 * duration and a truncated client IP — never headers, bodies, or secrets.
 */
export function logRequest(
  request: Request,
  response: Response,
  startedAt: number,
): void {
  const durationMs = Math.round(performance.now() - startedAt);
  const url = new URL(request.url);
  const entry = {
    ts: new Date().toISOString(),
    method: request.method,
    path: url.pathname,
    status: response.status,
    ms: durationMs,
  };
  console.error(JSON.stringify(entry));
}

export function logError(context: string, error: unknown): void {
  const message = error instanceof Error ? error.message : String(error);
  console.error(JSON.stringify({ ts: new Date().toISOString(), level: "error", context, message }));
}
