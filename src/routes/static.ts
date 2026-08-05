/**
 * GET/HEAD /* — serves files from `public/` using native Deno file APIs
 * only (`Deno.stat`, `Deno.open`). No third-party static-file-server
 * dependency: content-type comes from our own explicit map
 * (`lib/content_type.ts`), so behavior is deterministic and doesn't
 * depend on a MIME-sniffing library resolving correctly in every
 * environment.
 *
 * Directory listing is never offered, dotfiles are refused, and path
 * traversal (`..`) is rejected before touching the filesystem (OWASP:
 * don't expose anything beyond the intended static assets).
 */
import { STATUS_CODE } from "@std/http/status";
import { methodNotAllowed, notFound } from "../lib/http.ts";
import { contentTypeFor } from "../lib/content_type.ts";

const PUBLIC_ROOT = new URL("../../public/", import.meta.url);

/**
 * Resolves a request pathname to a file inside `PUBLIC_ROOT`, refusing
 * traversal and dotfiles. Returns `null` if the path is disallowed —
 * distinct from "not found", which is decided later by `Deno.stat`.
 */
function resolveAsset(pathname: string): URL | null {
  const segments = pathname.split("/").filter(Boolean);
  if (segments.some((segment) => segment === ".." || segment.startsWith("."))) {
    return null;
  }

  const resolved = new URL(segments.join("/"), PUBLIC_ROOT);
  // Belt-and-braces: confirm URL resolution didn't escape the public root
  // (it shouldn't, given the segment check above, but this is cheap and
  // removes any doubt).
  if (!resolved.pathname.startsWith(PUBLIC_ROOT.pathname)) return null;
  return resolved;
}

export async function serveStatic(request: Request): Promise<Response> {
  if (request.method !== "GET" && request.method !== "HEAD") {
    return methodNotAllowed(["GET", "HEAD"]);
  }

  const url = new URL(request.url);
  const target = resolveAsset(url.pathname);
  if (!target) return notFound();

  let stat: Deno.FileInfo;
  try {
    stat = await Deno.stat(target);
  } catch (error) {
    if (error instanceof Deno.errors.NotFound) return notFound();
    throw error;
  }
  if (!stat.isFile) return notFound();

  const headers = new Headers({
    "content-type": contentTypeFor(target.pathname),
    "content-length": String(stat.size),
    "cache-control": "public, max-age=3600",
  });
  if (stat.mtime) {
    headers.set("last-modified", stat.mtime.toUTCString());
  }

  if (request.method === "HEAD") {
    return new Response(null, { status: STATUS_CODE.OK, headers });
  }

  const file = await Deno.open(target, { read: true });
  return new Response(file.readable, { status: STATUS_CODE.OK, headers });
}
