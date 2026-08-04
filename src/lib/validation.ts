/**
 * Zod schemas — the single point of truth for what an inbound payload must
 * look like. OWASP A03/A04: validate all untrusted input, reject anything
 * that doesn't match, never trust the client.
 */
import { z } from "zod";

export const contactFormSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(120),
  email: z.string().trim().toLowerCase().email("Enter a valid email").max(254),
  phone: z
    .string()
    .trim()
    .max(30)
    .regex(/^[0-9+()\-.\s]*$/, "Phone number contains invalid characters")
    .optional()
    .or(z.literal("")),
  message: z.string().trim().min(1, "Message is required").max(2000),
  // Honeypot field: real users never see or fill this in (hidden via CSS).
  // Bots that autofill every field will. It must stay valid at the schema
  // level — the route handler is what decides to silently drop submissions
  // where it's non-empty, rather than exposing a validation error that
  // would teach bots what to avoid.
  website: z.string().max(500).optional().or(z.literal("")),
});

export type ContactForm = z.infer<typeof contactFormSchema>;

export function parseContactForm(payload: unknown) {
  return contactFormSchema.safeParse(payload);
}
