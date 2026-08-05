# M Elite Investment Homes

_Invest with the best._

Marketing site and contact form for **M Elite Investment Homes**, a custom and spec home builder
serving the Oklahoma City metro, owned by Melvin Haynes.

- **Phone:** [405-922-4662](tel:+14059224662)
- **Email:** [m.elite405@gmail.com](mailto:m.elite405@gmail.com)

## Stack

Deno-native, minimal-dependency by design:

- **Runtime:** Deno (`Deno.serve`, `URLPattern`, `Deno.stat` / `Deno.open`, `Deno.readTextFile` /
  `Deno.writeTextFile`, `crypto.randomUUID`) — no Node, no npm framework.
- **HTTP:** [`jsr:@std/http`](https://jsr.io/@std/http) for status codes (`@std/http/status`) only.
- **Validation:** [`jsr:@zod/zod`](https://jsr.io/@zod/zod) for the contact form schema.
- **UI:** plain HTML/CSS/JavaScript, no build step, no client framework.

No web framework (Oak, Express, etc.) — routing is a ~50-line dispatcher over the native
`URLPattern` API, and static file serving is a ~60-line handler over native `Deno.stat` /
`Deno.open` with an explicit MIME table (`src/lib/content_type.ts`) rather than a third-party
static-file-server dependency, so asset content-types are deterministic across environments.

## Architecture

```
main.ts                  Entry point — Deno.serve boot only
src/
  config.ts               Single source of truth for business info & server config
  server.ts                Composition root: routes + security headers + logging + error boundary
  lib/
    router.ts               Route table + dispatch (URLPattern-based)
    http.ts                  Response helpers (json/html/4xx/5xx)
    security.ts              OWASP security headers, same-origin check
    validation.ts            Zod schemas
    rate_limit.ts            In-memory fixed-window limiter
    contact_store.ts         Append-only JSONL persistence for leads
    logger.ts                Structured request/error logging
    content_type.ts          Explicit extension -> MIME type map
  routes/
    page.ts                  GET / — renders src/templates/index.html
    contact.ts                POST /api/contact — validate, rate-limit, persist
    static.ts                 Fallback static file serving (public/), native Deno.stat/Deno.open
  templates/
    index.html               HTML template (server-side token substitution)
public/                   Static assets: styles.css, app.js, favicon.svg, robots.txt
data/                     contact.jsonl lead storage (gitignored, created at runtime)
tests/                    Deno.test suites
```

### Design philosophy

- **Unix philosophy:** every function does one thing — a response helper builds a response, a route
  handler turns a request into data, the router only matches and dispatches. Nothing reaches past
  its own concern.
- **SOLID (in a functional idiom):** single-responsibility modules; the router is open to new routes
  without modifying its dispatch logic; handlers all share one `Handler` shape so any can be swapped
  in; the server module depends on that shape, not concrete handlers.
- **DRY:** business info lives once, in `config.ts`, and is consumed by both the HTML template and
  (indirectly) anything else that needs it. Response shaping goes through one set of helpers in
  `lib/http.ts`.
- **OWASP:** strict CSP (no inline scripts/styles), full security header set, same-origin check on
  the contact POST, input validation via Zod, request body size caps, a fixed-window rate limiter on
  the contact endpoint, a honeypot field that fails silently instead of revealing itself, and a
  centralized error boundary that never leaks internals.

## Running it

Requires [Deno](https://deno.com) 2.x.

```sh
deno task dev      # watch mode, http://localhost:8000
deno task start     # run once
deno task test      # run the test suite
deno task check     # type-check
deno task lint       # lint
deno task fmt        # format
```

Configuration is via environment variables (all optional):

| Variable | Default   | Purpose             |
| -------- | --------- | ------------------- |
| `PORT`   | `8000`    | HTTP listen port    |
| `HOST`   | `0.0.0.0` | HTTP listen address |

## Contact form

`POST /api/contact` accepts JSON: `{ name, email, phone?, message, website? }`. `website` is a
honeypot — leave it out or empty; a filled value causes a silent fake-success response instead of
the message being stored. Submissions are validated with Zod and appended to `data/contacts.jsonl`.

## Endpoints

| Method | Path           | Purpose                         |
| ------ | -------------- | ------------------------------- |
| GET    | `/`            | Marketing page                  |
| GET    | `/healthz`     | Liveness check (`{ ok: true }`) |
| POST   | `/api/contact` | Submit a lead                   |
| GET    | `/*`           | Static assets from `public/`    |
