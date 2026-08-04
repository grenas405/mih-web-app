/**
 * Single source of truth for business information.
 *
 * DRY: every route/template pulls from here instead of hard-coding copy.
 * Keep this module free of I/O — pure data only.
 */

export const business = Object.freeze({
  name: "M Elite Investment Homes",
  slogan: "Invest with the best.",
  description: "We specialize in building custom and spec homes across the Oklahoma City metro.",
  owner: "Melvin Haynes",
  phone: "405-922-4662",
  phoneHref: "tel:+14059224662",
  email: "m.elite405@gmail.com",
  city: "Oklahoma City, OK",
});

export const server = Object.freeze({
  /** Bind port; overridable via PORT env var. */
  port: Number(Deno.env.get("PORT") ?? 8000),
  hostname: Deno.env.get("HOST") ?? "0.0.0.0",
  /** Reject request bodies larger than this (bytes). OWASP: resource limits. */
  maxBodyBytes: 16 * 1024, // 16 KiB is generous for a contact form
  /** Sliding window rate limit for the contact endpoint. */
  rateLimit: {
    windowMs: 60_000,
    maxRequests: 5,
  },
});
