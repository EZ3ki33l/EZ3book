// Banc d'essai e2e : faux webhook Discord (4175) et service de contact réel (4176) branché dessus.
// Le site de test (serve-out.ts, 4173) transmet /api/contact au service.
import { createServer } from "node:http";
import { createRateLimiter } from "../services/contact/rate-limit.ts";
import {
  createContactServer,
  createWebhookPoster,
} from "../services/contact/server.ts";

const WEBHOOK_PORT = 4175;
const CONTACT_PORT = 4176;

let received: unknown[] = [];
const newLimiter = () =>
  createRateLimiter({ perIpPerHour: 3, globalPerHour: 100, now: Date.now });
let limiter = newLimiter();

createServer(async (req, res) => {
  if (req.method === "POST" && req.url === "/webhook") {
    const chunks: Buffer[] = [];
    for await (const chunk of req) chunks.push(chunk as Buffer);
    received.push(JSON.parse(Buffer.concat(chunks).toString("utf-8")));
    res.writeHead(204).end();
  } else if (req.method === "GET" && req.url === "/received") {
    res
      .writeHead(200, { "content-type": "application/json" })
      .end(JSON.stringify(received));
  } else if (req.method === "POST" && req.url === "/__reset") {
    received = [];
    limiter = newLimiter();
    res.writeHead(204).end();
  } else res.writeHead(404).end();
}).listen(WEBHOOK_PORT, "127.0.0.1");

createContactServer({
  // Horloge avancée de 10 s : un test qui remplit le formulaire vite ne tombe pas sous le délai minimal de 3 s.
  now: () => Date.now() + 10_000,
  allowedOrigin: "http://127.0.0.1:4173",
  limiter: {
    allow: (ip) => limiter.allow(ip),
    allowSend: () => limiter.allowSend(),
  },
  postWebhook: createWebhookPoster(`http://127.0.0.1:${WEBHOOK_PORT}/webhook`),
}).listen(CONTACT_PORT, "127.0.0.1");
