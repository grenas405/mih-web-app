# Changelog

All notable changes to this project are documented here.

## [1.0.1] - 2026-08-05

### Fixed

- Static assets (`styles.css`, `app.js`, `favicon.svg`) could be served with an incorrect
  `text/plain` content-type, or fail with a 500, depending on the local Deno cache/environment. Root
  cause: static file serving depended on `@std/http/file-server`'s `serveDir`, which pulls in
  `@std/media-types` (plus `@std/fs`, `@std/streams`, `@std/net`, `@std/html`) transitively for
  content-type detection — behavior that turned out to be environment-sensitive rather than
  deterministic. Combined with the strict CSP and `X-Content-Type-Options: nosniff` this project
  already sets, a wrong content-type made browsers refuse to apply the stylesheet or execute the
  script outright.
- Replaced `serveDir` with a ~60-line static handler (`src/routes/static.ts`) built on native
  `Deno.stat` / `Deno.open` plus an explicit extension → MIME map (`src/lib/content_type.ts`),
  removing the dependency (and its four transitive `@std/*` packages) entirely. This is also a
  closer fit for the original "Deno native + `@std/http` + zod only" stack than the convenience
  file-server was.
- `deno.json`'s import map now only declares `@std/http/status` (not the unused root `@std/http`
  module), shrinking `deno.lock` from 14 JSR packages to 4.
- Added `tests/static_test.ts`: content-type per asset type, HEAD support, 404 on missing files,
  dotfile and path-traversal rejection, and 405 with an `Allow` header for unsupported methods on a
  static path.

## [1.0.0] - 2026-08-04

### Added

- Initial implementation of the M Elite Investment Homes marketing site and contact API.
- Deno-native HTTP server (`Deno.serve`) with a minimal `URLPattern`-based router
  (`src/lib/router.ts`) — no web framework.
- Routes: `GET /` (templated marketing page), `GET /healthz`, `POST /api/contact`, and static asset
  serving from `public/` via `@std/http/file-server` as the router's fallback.
- Zod-validated contact form (`src/lib/validation.ts`) with a honeypot field that fails silently
  rather than exposing a validation error to bots.
- OWASP-aligned security headers (CSP, X-Frame-Options, X-Content-Type-Options, Referrer-Policy,
  Permissions-Policy, COOP/CORP, HSTS) applied to every response (`src/lib/security.ts`).
- Same-origin check and a fixed-window in-memory rate limiter (5 requests/minute/client) on
  `POST /api/contact`.
- Request body size cap (16 KiB) enforced independent of `Content-Length`.
- Append-only JSON-lines lead storage (`data/contacts.jsonl`, `src/lib/contact_store.ts`).
- Structured stderr request/error logging (`src/lib/logger.ts`).
- Black / gold / white UI (`public/styles.css`) with a self-drawing SVG blueprint-house signature
  element in the hero, serif display type paired with a system sans body face, and a 4-step build
  process section.
- Progressive-enhancement contact form client (`public/app.js`) — no external JS libraries.
- "On Record" credentials section (`#credentials`, between Process and Contact) linking out to the
  [COHBA member directory profile](https://members.cohba.org/directory/Details/m-elite-investments-llc-4336555)
  and the [M Elite Investments Facebook page](https://www.facebook.com/Meliteinvestments/), via two
  hand-built SVG "site sign" seals that reuse the hero blueprint's tick-mark and survey-dot motifs.
- Deno.test suites covering validation, rate limiting, and full request/response behavior
  (`tests/`).
- `deno.json` tasks: `dev`, `start`, `check`, `lint`, `fmt`, `test`.

### Fixed (during initial build, before first commit)

- Router: a catch-all static-file route registered as `GET /*` could match and return before the
  dispatcher finished checking whether a more specific route (e.g. `POST /api/contact`) matched the
  same path under a different method — causing `GET /api/contact` to 404 via the static handler
  instead of returning 405. Fixed by making static serving a `fallback` invoked only when no route
  matches the path at all, so method-mismatch detection for specific routes always takes priority.
- Contact honeypot: the Zod schema originally rejected any non-empty `website` value (`max(0)`),
  which meant bot submissions were caught by validation (400) before ever reaching the route
  handler's silent-drop logic, making that logic dead code and revealing the honeypot's presence via
  the error response. Fixed by letting the schema accept any string in that field and leaving the
  silent-drop decision entirely to the handler.
