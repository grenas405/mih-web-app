import { assertEquals } from "@std/assert";
import { serveStatic } from "../src/routes/static.ts";

Deno.test("serves an existing asset with the correct content-type", async () => {
  const response = await serveStatic(new Request("http://localhost/styles.css"));
  assertEquals(response.status, 200);
  assertEquals(response.headers.get("content-type"), "text/css; charset=utf-8");
  await response.body?.cancel();
});

Deno.test("serves JavaScript with a script-executable content-type", async () => {
  const response = await serveStatic(new Request("http://localhost/app.js"));
  assertEquals(response.status, 200);
  assertEquals(response.headers.get("content-type"), "text/javascript; charset=utf-8");
  await response.body?.cancel();
});

Deno.test("serves SVG with an image content-type", async () => {
  const response = await serveStatic(new Request("http://localhost/favicon.svg"));
  assertEquals(response.status, 200);
  assertEquals(response.headers.get("content-type"), "image/svg+xml");
  await response.body?.cancel();
});

Deno.test("HEAD returns headers with no body", async () => {
  const response = await serveStatic(
    new Request("http://localhost/styles.css", { method: "HEAD" }),
  );
  assertEquals(response.status, 200);
  assertEquals(response.body, null);
  assertEquals(response.headers.get("content-type"), "text/css; charset=utf-8");
});

Deno.test("missing file returns 404", async () => {
  const response = await serveStatic(new Request("http://localhost/does-not-exist.css"));
  assertEquals(response.status, 404);
});

Deno.test("path traversal is refused", async () => {
  const response = await serveStatic(
    new Request("http://localhost/../deno.json"),
  );
  assertEquals(response.status, 404);
});

Deno.test("encoded path traversal is refused", async () => {
  const response = await serveStatic(
    new Request("http://localhost/%2e%2e/deno.json"),
  );
  assertEquals(response.status, 404);
});

Deno.test("dotfiles are refused", async () => {
  const response = await serveStatic(new Request("http://localhost/.env"));
  assertEquals(response.status, 404);
});

Deno.test("directories are not listed", async () => {
  const response = await serveStatic(new Request("http://localhost/"));
  assertEquals(response.status, 404);
});

Deno.test("unsupported method on a static path is rejected", async () => {
  const response = await serveStatic(
    new Request("http://localhost/styles.css", { method: "POST" }),
  );
  assertEquals(response.status, 405);
  assertEquals(response.headers.get("allow"), "GET, HEAD");
});
