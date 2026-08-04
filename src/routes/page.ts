/**
 * GET / — renders the marketing page by substituting business info from
 * `config.ts` into the static HTML template. Keeps business data DRY:
 * one source (`config.ts`), consumed here and by the contact API alike.
 */
import { htmlResponse, internalError } from "../lib/http.ts";
import { logError } from "../lib/logger.ts";
import { business } from "../config.ts";

const TEMPLATE_URL = new URL("../templates/index.html", import.meta.url);

/** Cache the template in memory; re-read only if the file changes on disk. */
let cachedTemplate: string | null = null;

async function loadTemplate(): Promise<string> {
  if (cachedTemplate !== null) return cachedTemplate;
  cachedTemplate = await Deno.readTextFile(TEMPLATE_URL);
  return cachedTemplate;
}

/** Minimal HTML-escaping for values interpolated into the template. */
function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function render(template: string): string {
  const tokens: Record<string, string> = {
    BUSINESS_NAME: business.name,
    SLOGAN: business.slogan,
    DESCRIPTION: business.description,
    OWNER: business.owner,
    PHONE: business.phone,
    PHONE_HREF: business.phoneHref,
    EMAIL: business.email,
    CITY: business.city,
    YEAR: String(new Date().getFullYear()),
  };

  return template.replace(/{{\s*(\w+)\s*}}/g, (match, key: string) => {
    const value = tokens[key];
    return value === undefined ? match : escapeHtml(value);
  });
}

export async function renderHome(): Promise<Response> {
  try {
    const template = await loadTemplate();
    const html = render(template);
    return htmlResponse(html, {
      headers: { "cache-control": "public, max-age=300" },
    });
  } catch (error) {
    logError("page:render", error);
    return internalError();
  }
}
