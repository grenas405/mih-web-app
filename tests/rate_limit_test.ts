import { assertEquals } from "@std/assert";
import { createRateLimiter } from "../src/lib/rate_limit.ts";

Deno.test("allows requests under the limit, blocks over it", () => {
  const check = createRateLimiter(60_000, 3);

  assertEquals(check("client-a").allowed, true);
  assertEquals(check("client-a").allowed, true);
  assertEquals(check("client-a").allowed, true);
  assertEquals(check("client-a").allowed, false);
});

Deno.test("tracks separate keys independently", () => {
  const check = createRateLimiter(60_000, 1);

  assertEquals(check("client-a").allowed, true);
  assertEquals(check("client-b").allowed, true);
  assertEquals(check("client-a").allowed, false);
});
