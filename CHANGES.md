# Changelog

All notable changes to this project are documented here.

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
