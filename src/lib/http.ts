/**
 * Small, explicit HTTP response helpers.
 *
 * Unix philosophy: each function does exactly one thing and composes with
 * the others. No hidden framework magic — every handler just returns a
 * standard `Response`.
 */
import { STATUS_CODE, STATUS_TEXT, type StatusCode } from "@std/http/status";

export function jsonResponse(
  body: unknown,
  init: { status?: StatusCode; headers?: HeadersInit } = {},
): Response {
  const headers = new Headers(init.headers);
  headers.set("content-type", "application/json; charset=utf-8");
  return new Response(JSON.stringify(body), {
    status: init.status ?? STATUS_CODE.OK,
    headers,
  });
}

export function htmlResponse(
  body: string,
  init: { status?: StatusCode; headers?: HeadersInit } = {},
): Response {
  const headers = new Headers(init.headers);
  headers.set("content-type", "text/html; charset=utf-8");
  return new Response(body, {
    status: init.status ?? STATUS_CODE.OK,
    headers,
  });
}

export function notFound(): Response {
  return jsonResponse(
    { error: STATUS_TEXT[STATUS_CODE.NotFound] },
    { status: STATUS_CODE.NotFound },
  );
}

export function methodNotAllowed(allowed: readonly string[]): Response {
  return jsonResponse(
    { error: STATUS_TEXT[STATUS_CODE.MethodNotAllowed] },
    {
      status: STATUS_CODE.MethodNotAllowed,
      headers: { allow: allowed.join(", ") },
    },
  );
}

export function badRequest(message: string, details?: unknown): Response {
  return jsonResponse(
    { error: message, details },
    { status: STATUS_CODE.BadRequest },
  );
}

export function tooManyRequests(retryAfterSeconds: number): Response {
  return jsonResponse(
    { error: STATUS_TEXT[STATUS_CODE.TooManyRequests] },
    {
      status: STATUS_CODE.TooManyRequests,
      headers: { "retry-after": String(retryAfterSeconds) },
    },
  );
}

export function payloadTooLarge(): Response {
  return jsonResponse(
    { error: STATUS_TEXT[STATUS_CODE.ContentTooLarge] },
    { status: STATUS_CODE.ContentTooLarge },
  );
}

/** Centralized 500 handler — never leak internals (OWASP A05). */
export function internalError(): Response {
  return jsonResponse(
    { error: STATUS_TEXT[STATUS_CODE.InternalServerError] },
    { status: STATUS_CODE.InternalServerError },
  );
}
