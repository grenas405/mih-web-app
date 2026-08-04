import { assertEquals } from "@std/assert";
import { parseContactForm } from "../src/lib/validation.ts";

Deno.test("accepts a well-formed contact submission", () => {
  const result = parseContactForm({
    name: "Jordan Reyes",
    email: "Jordan@Example.com",
    phone: "405-555-0100",
    message: "Interested in a spec home in Edmond.",
    website: "",
  });
  assertEquals(result.success, true);
  if (result.success) {
    // email is normalized to lowercase
    assertEquals(result.data.email, "jordan@example.com");
  }
});

Deno.test("rejects a missing name", () => {
  const result = parseContactForm({
    name: "",
    email: "jordan@example.com",
    message: "Hello",
  });
  assertEquals(result.success, false);
});

Deno.test("rejects an invalid email", () => {
  const result = parseContactForm({
    name: "Jordan",
    email: "not-an-email",
    message: "Hello",
  });
  assertEquals(result.success, false);
});

Deno.test("rejects an over-length message", () => {
  const result = parseContactForm({
    name: "Jordan",
    email: "jordan@example.com",
    message: "x".repeat(2001),
  });
  assertEquals(result.success, false);
});

Deno.test("rejects a phone number with letters", () => {
  const result = parseContactForm({
    name: "Jordan",
    email: "jordan@example.com",
    phone: "call-me-maybe",
    message: "Hello",
  });
  assertEquals(result.success, false);
});

Deno.test("honeypot field is accepted at the schema level", () => {
  // The schema must not reject a filled honeypot — otherwise a bot gets a
  // validation error instead of a silent fake success. The route handler
  // (see tests/server_test.ts) is what drops it; see src/lib/validation.ts.
  const result = parseContactForm({
    name: "Bot",
    email: "bot@example.com",
    message: "spam",
    website: "http://spam.example",
  });
  assertEquals(result.success, true);
});
