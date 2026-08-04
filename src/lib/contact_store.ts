/**
 * Append-only JSON-lines store for contact form submissions.
 *
 * Deliberately the simplest thing that works: one file, one append per
 * submission, no database dependency. `Deno.writeTextFile` with `append`
 * and `createNew`-free flags is atomic enough for a low-volume lead form.
 */
import type { ContactForm } from "./validation.ts";

const DATA_DIR = new URL("../../data/", import.meta.url);
const CONTACTS_FILE = new URL("contacts.jsonl", DATA_DIR);

export interface StoredContact extends ContactForm {
  receivedAt: string;
  id: string;
}

export async function appendContact(form: ContactForm): Promise<StoredContact> {
  await Deno.mkdir(DATA_DIR, { recursive: true });

  const record: StoredContact = {
    id: crypto.randomUUID(),
    receivedAt: new Date().toISOString(),
    name: form.name,
    email: form.email,
    phone: form.phone || undefined,
    message: form.message,
  };

  const line = JSON.stringify(record) + "\n";
  await Deno.writeTextFile(CONTACTS_FILE, line, { append: true, create: true });
  return record;
}
