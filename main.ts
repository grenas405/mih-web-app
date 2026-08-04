/**
 * Entry point. Boots the HTTP server using Deno's native `Deno.serve` —
 * no framework, just the platform.
 */
import { createHandler } from "./src/server.ts";
import { server as serverConfig } from "./src/config.ts";

if (import.meta.main) {
  const handler = createHandler();

  Deno.serve(
    { port: serverConfig.port, hostname: serverConfig.hostname },
    handler,
  );

  console.error(
    `M Elite Investment Homes listening on http://${serverConfig.hostname}:${serverConfig.port}`,
  );
}
