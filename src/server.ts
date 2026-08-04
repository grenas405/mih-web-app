/**
 * Wires routes into a single fetch handler. This is the composition root:
 * the only place that knows about every route, every cross-cutting
 * concern (security headers, logging, error boundary) lives here so
 * individual handlers can stay pure and single-purpose.
 */
import { createRouter, defineRoute } from "./lib/router.ts";
import { applySecurityHeaders } from "./lib/security.ts";
import { internalError, jsonResponse } from "./lib/http.ts";
import { logError, logRequest } from "./lib/logger.ts";
import { renderHome } from "./routes/page.ts";
import { serveStatic } from "./routes/static.ts";
import { handleContact } from "./routes/contact.ts";

const routes = [
  defineRoute("GET", "/", () => renderHome()),
  defineRoute("GET", "/healthz", () => jsonResponse({ ok: true })),
  defineRoute("POST", "/api/contact", (request, _match) => handleContact(request)),
];

// Anything whose path didn't match a route above falls through to the
// static file server (public/) — see createRouter's doc comment for why
// this is a fallback rather than a `GET /*` route.
const dispatch = createRouter(routes, (request) => serveStatic(request));

export function createHandler(): (request: Request) => Promise<Response> {
  return async function handle(request: Request): Promise<Response> {
    const startedAt = performance.now();
    let response: Response;

    try {
      response = await dispatch(request);
    } catch (error) {
      logError("dispatch", error);
      response = internalError();
    }

    response = applySecurityHeaders(response);
    logRequest(request, response, startedAt);
    return response;
  };
}
