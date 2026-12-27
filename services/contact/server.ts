// Service de contact : Node minimal, sans disque. Journaux limités à la date et au code de réponse.
import { createServer, type IncomingMessage } from "node:http";
import { parseContactEnv } from "../../lib/schemas/env.ts";
import { handleContact, MAX_BODY_BYTES, type ContactDeps } from "./handler.ts";
import { renderPage } from "./pages.ts";
import { createRateLimiter } from "./rate-limit.ts";

const READ_TIMEOUT_MS = 10_000;
const WEBHOOK_TIMEOUT_MS = 5_000;

// Lit au plus MAX_BODY_BYTES + 1 octets : le handler répond 413 s'il y en a davantage.
function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let size = 0;
    const done = () => {
      req.off("data", onData);
      req.pause();
      resolve(Buffer.concat(chunks).toString("utf-8"));
    };
    const onData = (chunk: Buffer) => {
      chunks.push(chunk);
      size += chunk.length;
      if (size > MAX_BODY_BYTES) done();
    };
    req.on("data", onData).on("end", done).on("error", reject);
  });
}

export function createWebhookPoster(url: string): ContactDeps["postWebhook"] {
  return async (payload) => {
    const res = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(WEBHOOK_TIMEOUT_MS),
    });
    return { status: res.status };
  };
}

export function createContactServer(deps: ContactDeps) {
  const server = createServer(async (req, res) => {
    const respond = (
      status: number,
      type: string,
      body: string,
      extra: Record<string, string> = {},
    ) => {
      console.log(`${new Date().toISOString()} ${status}`);
      res
        .writeHead(status, {
          "content-type": type,
          "cache-control": "no-store",
          connection: "close",
          ...extra,
        })
        .end(body);
    };
    try {
      const headers = Object.fromEntries(
        Object.entries(req.headers).filter(
          (entry): entry is [string, string] => typeof entry[1] === "string",
        ),
      );
      const result = await handleContact(
        {
          method: req.method ?? "",
          headers,
          bodyText: req.method === "POST" ? await readBody(req) : "",
          // nginx écrase X-Real-IP ; le service n'est joignable que par lui (réseau interne).
          ip: headers["x-real-ip"] ?? req.socket.remoteAddress ?? "unknown",
        },
        deps,
      );
      const extra: Record<string, string> =
        result.status === 405 ? { allow: "POST" } : {};
      // Un `fetch` du site demande du JSON ; le formulaire classique reçoit une page.
      if (headers["accept"]?.includes("application/json"))
        respond(
          result.status,
          "application/json; charset=utf-8",
          JSON.stringify(result.body),
          extra,
        );
      else
        respond(
          result.status,
          "text/html; charset=utf-8",
          renderPage(
            result.body.ok ? "ok" : (result.body.code ?? "bad_request"),
          ),
          extra,
        );
    } catch {
      respond(500, "text/plain; charset=utf-8", "Erreur\n");
    }
  });
  server.requestTimeout = READ_TIMEOUT_MS;
  server.headersTimeout = READ_TIMEOUT_MS;
  return server;
}

if (import.meta.main) {
  const env = parseContactEnv(process.env);
  const postAlert =
    env.DISCORD_ALERT_WEBHOOK_URL &&
    createWebhookPoster(env.DISCORD_ALERT_WEBHOOK_URL);
  createContactServer({
    now: () => Date.now(),
    allowedOrigin: env.ALLOWED_ORIGIN,
    limiter: createRateLimiter({
      perIpPerHour: 5,
      globalPerHour: 30,
      now: () => Date.now(),
    }),
    postWebhook: createWebhookPoster(env.DISCORD_WEBHOOK_URL),
    alertUndelivered: postAlert
      ? () =>
          postAlert({
            content:
              "⚠️ Un message du formulaire de contact n'a pas pu être livré. Le visiteur a été invité à réessayer. Vérifier DISCORD_WEBHOOK_URL.",
            allowed_mentions: { parse: [] },
          })
      : undefined,
  }).listen(env.PORT, "0.0.0.0");
}
