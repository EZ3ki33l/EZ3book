import { beforeEach, describe, expect, test } from "vitest";
import {
  handleContact,
  type ContactDeps,
} from "../../services/contact/handler.ts";
import { createRateLimiter } from "../../services/contact/rate-limit.ts";

const ORIGIN = "https://ez3ki33l.ovh";
const WEBHOOK_URL = "https://discord.com/api/webhooks/1/SECRET-WEBHOOK-TOKEN";
const NOW = 1_800_000_000_000;

const fields = {
  name: "Alice",
  email: "alice@exemple.fr",
  message: "Bonjour, je voudrais échanger avec vous.",
  website: "",
  lang: "fr",
};
const form = (o: Record<string, string> = {}) =>
  new URLSearchParams({ ...fields, ...o }).toString();

let calls: unknown[];
let now: number;
let webhookStatus: number | "throw";
const deps = (over: Partial<ContactDeps> = {}): ContactDeps => ({
  now: () => now,
  allowedOrigin: ORIGIN,
  limiter: createRateLimiter({
    perIpPerHour: 5,
    globalPerHour: 30,
    now: () => now,
  }),
  async postWebhook(payload) {
    calls.push(payload);
    if (webhookStatus === "throw") throw new Error(WEBHOOK_URL);
    return { status: webhookStatus };
  },
  ...over,
});
const req = (over: Record<string, unknown> = {}) => ({
  method: "POST",
  headers: {
    origin: ORIGIN,
    "content-type": "application/x-www-form-urlencoded",
  } as Record<string, string>,
  bodyText: form(),
  ip: "1.1.1.1",
  ...over,
});

beforeEach(() => {
  calls = [];
  now = NOW;
  webhookStatus = 204;
});

describe("handleContact : requête valide", () => {
  test("exactement un appel au webhook, réponse 200", async () => {
    const res = await handleContact(req(), deps());
    expect(res).toEqual({ status: 200, body: { ok: true } });
    expect(calls).toHaveLength(1);
    expect(JSON.stringify(calls[0])).toContain("alice@exemple.fr");
  });

  test("JSON accepté, avec ou sans paramètre de charset", async () => {
    const res = await handleContact(
      req({
        headers: {
          origin: ORIGIN,
          "content-type": "application/json; charset=utf-8",
        },
        bodyText: JSON.stringify(fields),
      }),
      deps(),
    );
    expect(res.status).toBe(200);
  });

  test("startedAt absent : accepté", async () => {
    expect((await handleContact(req(), deps())).status).toBe(200);
  });

  test("startedAt reçu en chaîne (formulaire classique) : converti en nombre", async () => {
    const ok = form({ startedAt: String(NOW - 10_000) });
    expect((await handleContact(req({ bodyText: ok }), deps())).status).toBe(
      200,
    );
  });

  test("startedAt dans le futur (horloge du visiteur en avance) : ignoré, pas de refus", async () => {
    const body = form({ startedAt: String(NOW + 60_000) });
    expect((await handleContact(req({ bodyText: body }), deps())).status).toBe(
      200,
    );
  });
});

describe("handleContact : refus", () => {
  const bad = { status: 400, body: { ok: false, code: "bad_request" } };

  test.each([
    [
      "Origin différent",
      {
        headers: {
          origin: "https://evil.example",
          "content-type": "application/x-www-form-urlencoded",
        },
      },
    ],
    [
      "Origin absent",
      { headers: { "content-type": "application/x-www-form-urlencoded" } },
    ],
    ["champ inconnu", { bodyText: form({ extra: "x" }) }],
    ["champ répété", { bodyText: form() + "&name=Bob" }],
    ["email invalide", { bodyText: form({ email: "pas-un-email" }) }],
    ["message trop court", { bodyText: form({ message: "court" }) }],
    ["startedAt non numérique", { bodyText: form({ startedAt: "abc" }) }],
    [
      "rempli en moins de 3 s",
      { bodyText: form({ startedAt: String(NOW - 1000) }) },
    ],
    [
      "JSON invalide",
      {
        headers: { origin: ORIGIN, "content-type": "application/json" },
        bodyText: "{pas du json",
      },
    ],
    [
      "JSON qui n'est pas un objet",
      {
        headers: { origin: ORIGIN, "content-type": "application/json" },
        bodyText: "[1,2]",
      },
    ],
  ])("%s : 400 sans appel au webhook", async (_label, over) => {
    expect(await handleContact(req(over), deps())).toEqual(bad);
    expect(calls).toHaveLength(0);
  });

  test("méthode autre que POST : 405", async () => {
    for (const method of ["GET", "PUT", "DELETE"]) {
      const res = await handleContact(req({ method }), deps());
      expect(res.status).toBe(405);
    }
    expect(calls).toHaveLength(0);
  });

  test("Content-Type inattendu : 415", async () => {
    const res = await handleContact(
      req({ headers: { origin: ORIGIN, "content-type": "text/plain" } }),
      deps(),
    );
    expect(res.status).toBe(415);
    expect(calls).toHaveLength(0);
  });

  test("corps de plus de 8 Ko : 413 (octets, pas caractères)", async () => {
    const big = form({ message: "é".repeat(4200) }); // 8400 octets
    expect(Buffer.byteLength(big)).toBeGreaterThan(8192);
    const res = await handleContact(req({ bodyText: big }), deps());
    expect(res.status).toBe(413);
    expect(calls).toHaveLength(0);
  });

  test("champ piège rempli : 200 factice, aucun appel au webhook", async () => {
    const res = await handleContact(
      req({ bodyText: form({ website: "http://spam.example" }) }),
      deps(),
    );
    expect(res).toEqual({ status: 200, body: { ok: true } });
    expect(calls).toHaveLength(0);
  });
});

describe("handleContact : webhook en échec", () => {
  test.each([429, 500, 502])(
    "le webhook répond %i : 503 sans l'URL ni aucun détail",
    async (status) => {
      webhookStatus = status;
      const res = await handleContact(req(), deps());
      expect(res).toEqual({
        status: 503,
        body: { ok: false, code: "unavailable" },
      });
      expect(JSON.stringify(res)).not.toMatch(/discord|webhook|SECRET/i);
    },
  );

  test("le webhook lève (réseau, délai) : 503 générique", async () => {
    webhookStatus = "throw";
    const res = await handleContact(req(), deps());
    expect(res).toEqual({
      status: 503,
      body: { ok: false, code: "unavailable" },
    });
    expect(JSON.stringify(res)).not.toContain("SECRET");
  });
});

describe("handleContact : alerte de message non livré", () => {
  const withAlert = () => {
    const alerts: unknown[][] = [];
    const alertUndelivered = async (...args: unknown[]) => {
      alerts.push(args);
      throw new Error("alerte en panne");
    };
    return { alerts, d: deps({ alertUndelivered }) };
  };

  test.each([404, "throw"] as const)(
    "webhook en échec (%s) : une alerte sans contenu du visiteur, 503 même si elle échoue",
    async (status) => {
      webhookStatus = status;
      const { alerts, d } = withAlert();
      expect((await handleContact(req(), d)).status).toBe(503);
      expect(alerts).toEqual([[]]);
    },
  );

  test("message livré ou requête refusée : aucune alerte", async () => {
    const { alerts, d } = withAlert();
    await handleContact(req(), d);
    await handleContact(req({ bodyText: form({ email: "x" }) }), d);
    expect(alerts).toEqual([]);
  });
});

describe("handleContact : limiteur", () => {
  test("la 6e requête d'une même IP est refusée sans appel au webhook, et repasse une heure plus tard", async () => {
    const d = deps();
    for (let i = 0; i < 5; i++)
      expect((await handleContact(req(), d)).status).toBe(200);
    expect(calls).toHaveLength(5);
    const sixth = await handleContact(req(), d);
    expect(sixth).toEqual({
      status: 429,
      body: { ok: false, code: "rate_limited" },
    });
    expect(calls).toHaveLength(5);
    now += 3_600_001;
    expect((await handleContact(req(), d)).status).toBe(200);
  });

  test("limite globale respectée", async () => {
    const d = deps();
    for (let i = 0; i < 30; i++)
      expect((await handleContact(req({ ip: `9.9.9.${i}` }), d)).status).toBe(
        200,
      );
    expect((await handleContact(req({ ip: "8.8.8.8" }), d)).status).toBe(429);
  });

  test("six IP qui envoient n'importe quoi ne bloquent pas un vrai visiteur", async () => {
    const d = deps();
    for (let ip = 0; ip < 6; ip++)
      for (let i = 0; i < 5; i++)
        await handleContact(
          req({
            ip: `6.6.6.${ip}`,
            bodyText: i % 2 ? "n'importe quoi" : form({ website: "x" }),
          }),
          d,
        );
    expect((await handleContact(req(), d)).status).toBe(200);
    expect(calls).toHaveLength(1);
  });

  test("le champ piège compte dans la limite (un robot ne peut pas spammer gratuitement)", async () => {
    const d = deps();
    for (let i = 0; i < 5; i++)
      await handleContact(req({ bodyText: form({ website: "x" }) }), d);
    expect((await handleContact(req(), d)).status).toBe(429);
  });
});
