/**
 * GET /* — serves files from `public/` (CSS, JS, images). Directory
 * listing is disabled and dotfiles are refused (OWASP: don't expose
 * anything beyond the intended static assets).
 */
import { serveDir } from "@std/http/file-server";

const PUBLIC_ROOT = new URL("../../public/", import.meta.url).pathname;

export function serveStatic(request: Request): Promise<Response> {
  return serveDir(request, {
    fsRoot: PUBLIC_ROOT,
    showDirListing: false,
    showDotfiles: false,
    showIndex: true,
    quiet: true,
  });
}
