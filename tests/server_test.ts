import { assertEquals, assertStringIncludes } from "@std/assert";
import { createHandler } from "../src/server.ts";

const handle = createHandler();

Deno.test("GET / renders the home page with business info", async () => {
  const response = await handle(new Request("http://localhost/"));
  assertEquals(response.status, 200);
  const body = await response.text();
  assertStringIncludes(body, "M Elite Investment Homes");
  assertStringIncludes(body, "Invest with the best.");
  assertStringIncludes(body, "405-922-4662");
});

Deno.test("GET / links to the COHBA member directory and Facebook page", async () => {
  const response = await handle(new Request("http://localhost/"));
  const body = await response.text();
  assertStringIncludes(
    body,
    'href="https://members.cohba.org/directory/Details/m-elite-investments-llc-4336555"',
  );
  assertStringIncludes(body, 'href="https://www.facebook.com/Meliteinvestments/"');
  // Both external links should open safely in a new tab.
  const externalLinkPattern =
    /<a\s+class="seal"\s+href="https:\/\/[^"]+"\s+target="_blank"\s+rel="noopener noreferrer"/g;
  assertEquals(body.match(externalLinkPattern)?.length, 2);
});

Deno.test("GET /healthz reports ok", async () => {
  const response = await handle(new Request("http://localhost/healthz"));
  assertEquals(response.status, 200);
  assertEquals(await response.json(), { ok: true });
});

Deno.test("unknown route returns 404", async () => {
  const response = await handle(new Request("http://localhost/nope"));
  assertEquals(response.status, 404);
});

Deno.test("GET on contact-only route returns 405 with Allow header", async () => {
  const response = await handle(new Request("http://localhost/api/contact"));
  assertEquals(response.status, 405);
  assertEquals(response.headers.get("allow"), "POST");
});

Deno.test("security headers are present on every response", async () => {
  const response = await handle(new Request("http://localhost/healthz"));
  assertEquals(
    response.headers.get("x-content-type-options"),
    "nosniff",
  );
  assertEquals(response.headers.get("x-frame-options"), "DENY");
  assertStringIncludes(
    response.headers.get("content-security-policy") ?? "",
    "default-src 'self'",
  );
});

Deno.test("POST /api/contact rejects invalid payloads with 400", async () => {
  const response = await handle(
    new Request("http://localhost/api/contact", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: "", email: "bad", message: "" }),
    }),
  );
  assertEquals(response.status, 400);
});

Deno.test("POST /api/contact accepts a valid payload", async () => {
  const response = await handle(
    new Request("http://localhost/api/contact", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        name: "Test User",
        email: "test@example.com",
        message: "Interested in a custom build.",
      }),
    }),
  );
  assertEquals(response.status, 201);
  assertEquals(await response.json(), { ok: true });
});

Deno.test("POST /api/contact silently accepts but drops honeypot spam", async () => {
  const response = await handle(
    new Request("http://localhost/api/contact", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        name: "Bot",
        email: "bot@example.com",
        message: "spam",
        website: "http://spam.example",
      }),
    }),
  );
  assertEquals(response.status, 200);
});

Deno.test("POST /api/contact rejects cross-site origin", async () => {
  const response = await handle(
    new Request("http://localhost/api/contact", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin: "https://evil.example",
      },
      body: JSON.stringify({
        name: "Test",
        email: "test@example.com",
        message: "hi",
      }),
    }),
  );
  assertEquals(response.status, 400);
});
