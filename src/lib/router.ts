/**
 * Minimal explicit router built on the native `URLPattern` API.
 *
 * No framework: a route table is just data, and dispatch is a single pure
 * function over that data (Open/Closed — add routes without touching the
 * dispatcher; Dependency Inversion — the server depends on the `Handler`
 * shape, not on any concrete route).
 */
import { methodNotAllowed, notFound } from "./http.ts";

export type Handler = (
  request: Request,
  match: URLPatternResult,
) => Response | Promise<Response>;

/** A terminal handler with no path parameters — used for the static fallback. */
export type FallbackHandler = (request: Request) => Response | Promise<Response>;

export interface Route {
  method: string;
  pattern: URLPattern;
  handler: Handler;
}

export function defineRoute(method: string, path: string, handler: Handler): Route {
  return { method, pattern: new URLPattern({ pathname: path }), handler };
}

/**
 * Dispatches to the first route whose method and path both match. If a
 * route's path matches but its method doesn't, that's remembered as a 405
 * candidate rather than falling through — so a specific route (e.g.
 * `POST /api/contact`) correctly shadows the static-file `fallback` for
 * other methods on that same path, instead of the fallback silently
 * claiming it as "not found".
 *
 * `fallback` runs only when no route matched the path at all — this is
 * where static file serving belongs, since "serve whatever file exists at
 * this path" is a last resort, not a route with its own identity.
 */
export function createRouter(routes: readonly Route[], fallback?: FallbackHandler) {
  return async function dispatch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    const methodMatches: Route[] = [];

    for (const route of routes) {
      const match = route.pattern.exec(url);
      if (!match) continue;
      if (route.method === request.method) {
        return await route.handler(request, match);
      }
      methodMatches.push(route);
    }

    if (methodMatches.length > 0) {
      return methodNotAllowed(methodMatches.map((r) => r.method));
    }
    if (fallback) {
      return await fallback(request);
    }
    return notFound();
  };
}
