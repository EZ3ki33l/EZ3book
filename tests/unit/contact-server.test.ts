import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { createContactServer } from "../../services/contact/server.ts";
import { createRateLimiter } from "../../services/contact/rate-limit.ts";

const ORIGIN = "https://ez3ki33l.ovh";
const received: unknown[] = [];
const server = createContactServer({
  now: () => Date.now(),
  allowedOrigin: ORIGIN,
  limiter: createRateLimiter({
    perIpPerHour: 3,
    globalPerHour: 100,
    now: () => Date.now(),
  }),
  async postWebhook(payload) {
    received.push(payload);
    return { status: 204 };
  },
});
let base: string;
beforeAll(async () => {
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
afterAll(() => {
  server.closeAllConnections();
  server.close();
});

const body = new URLSearchParams({
  name: "<script>alert(1)</script>",
  email: "alice@exemple.fr",
  message: "Bonjour, je voudrais échanger avec vous.",
  website: "",
  lang: "fr",
}).toString();
const post = (init: RequestInit & { headers?: Record<string, string> } = {}) =>
  fetch(base, {
    method: "POST",
    body,
    ...init,
    headers: {
      origin: ORIGIN,
      "content-type": "application/x-www-form-urlencoded",
      ...init.headers,
    },
  });

describe("serveur de contact", () => {
  test("formulaire classique : page HTML bilingue qui ne renvoie rien du visiteur", async () => {
    const res = await post();
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("text/html");
    expect(res.headers.get("cache-control")).toBe("no-store");
    const html = await res.text();
    expect(html).toContain("Message envoyé");
    expect(html).toContain("Message sent");
    expect(html).not.toContain("script>alert");
    expect(received).toHaveLength(1);
  });

  test("Accept: application/json : réponse JSON", async () => {
    const res = await post({ headers: { accept: "application/json" } });
    expect(await res.json()).toEqual({ ok: true });
  });

  test("corps de plus de 8 Ko : 413 sans appel au webhook", async () => {
    const before = received.length;
    const res = await post({ body: "message=" + "a".repeat(20_000) });
    expect(res.status).toBe(413);
    expect(received).toHaveLength(before);
  });

  test("GET : 405 avec Allow: POST", async () => {
    const res = await fetch(base);
    expect(res.status).toBe(405);
    expect(res.headers.get("allow")).toBe("POST");
  });

  test("X-Real-IP (posé par nginx) sert de clé au limiteur, pas l'adresse du socket", async () => {
    const as = (ip: string) => post({ headers: { "x-real-ip": ip } });
    for (let i = 0; i < 3; i++)
      expect((await as("203.0.113.9")).status).toBe(200);
    expect((await as("203.0.113.9")).status).toBe(429);
    expect((await as("203.0.113.10")).status).toBe(200);
  });
});
