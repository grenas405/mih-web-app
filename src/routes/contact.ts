/**
 * POST /api/contact — validates and persists a lead inquiry.
 *
 * Single responsibility: turn an HTTP request into a stored, validated
 * contact record (or a well-formed error response). No HTML, no routing
 * logic lives here.
 */
import { badRequest, jsonResponse, payloadTooLarge, tooManyRequests } from "../lib/http.ts";
import { isTrustedOrigin } from "../lib/security.ts";
import { parseContactForm } from "../lib/validation.ts";
import { clientKey, createRateLimiter } from "../lib/rate_limit.ts";
import { logError } from "../lib/logger.ts";
import { server as serverConfig } from "../config.ts";
import { appendContact } from "../lib/contact_store.ts";
import { STATUS_CODE } from "@std/http/status";

const checkRateLimit = createRateLimiter(
  serverConfig.rateLimit.windowMs,
  serverConfig.rateLimit.maxRequests,
);

async function readJsonBody(request: Request): Promise<unknown> {
  const contentLength = Number(request.headers.get("content-length") ?? "0");
  if (contentLength > serverConfig.maxBodyBytes) {
    throw new RangeError("payload-too-large");
  }

  // Belt-and-braces: also cap the actual bytes read in case content-length
  // was absent or lied about.
  const reader = request.body?.getReader();
  if (!reader) return {};

  const chunks: Uint8Array[] = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > serverConfig.maxBodyBytes) {
      throw new RangeError("payload-too-large");
    }
    chunks.push(value);
  }

  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  const text = new TextDecoder().decode(bytes);
  return text.length > 0 ? JSON.parse(text) : {};
}

export async function handleContact(request: Request, connAddr?: string): Promise<Response> {
  if (!isTrustedOrigin(request)) {
    return badRequest("Cross-site request rejected");
  }

  const key = clientKey(request, connAddr);
  const { allowed, retryAfterSeconds } = checkRateLimit(key);
  if (!allowed) {
    return tooManyRequests(retryAfterSeconds);
  }

  let payload: unknown;
  try {
    payload = await readJsonBody(request);
  } catch (error) {
    if (error instanceof RangeError) return payloadTooLarge();
    return badRequest("Body must be valid JSON");
  }

  const result = parseContactForm(payload);
  if (!result.success) {
    return badRequest("Validation failed", result.error.flatten().fieldErrors);
  }

  // Honeypot tripped: pretend success so bots don't learn to adapt.
  if (result.data.website) {
    return jsonResponse({ ok: true }, { status: STATUS_CODE.OK });
  }

  try {
    await appendContact(result.data);
  } catch (error) {
    logError("contact:persist", error);
    return jsonResponse({ error: "Unable to save your message" }, {
      status: STATUS_CODE.InternalServerError,
    });
  }

  return jsonResponse({ ok: true }, { status: STATUS_CODE.Created });
}
