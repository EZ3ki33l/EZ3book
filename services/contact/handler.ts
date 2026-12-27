import { ContactInputSchema } from "../../lib/schemas/contact.ts";
import { formatDiscordMessage } from "./format.ts";
import type { createRateLimiter } from "./rate-limit.ts";

export const MAX_BODY_BYTES = 8192;
const MIN_FILL_MS = 3000;

export type ContactRequest = {
  method: string;
  // Clés en minuscules (comme `node:http`).
  headers: Record<string, string>;
  bodyText: string;
  ip: string;
};
export type ContactDeps = {
  now(): number;
  allowedOrigin: string;
  limiter: ReturnType<typeof createRateLimiter>;
  postWebhook(payload: unknown): Promise<{ status: number }>;
  // Prévient le propriétaire qu'un message n'est pas arrivé ; ne reçoit rien du visiteur.
  alertUndelivered?(): Promise<unknown>;
};
export type ContactResponse = {
  status: number;
  body: { ok: boolean; code?: "bad_request" | "rate_limited" | "unavailable" };
};

const ok: ContactResponse = { status: 200, body: { ok: true } };
const fail = (
  status: number,
  code: "bad_request" | "rate_limited" | "unavailable",
): ContactResponse => ({ status, body: { ok: false, code } });

// Champs du corps sous forme d'objet ; `null` si le corps est illisible, vide de sens ou répète un champ.
function parseFields(
  contentType: string,
  bodyText: string,
): Record<string, unknown> | null {
  if (contentType === "application/json") {
    try {
      const value: unknown = JSON.parse(bodyText);
      return typeof value === "object" &&
        value !== null &&
        !Array.isArray(value)
        ? (value as Record<string, unknown>)
        : null;
    } catch {
      return null;
    }
  }
  const entries = [...new URLSearchParams(bodyText)];
  const keys = new Set(entries.map(([key]) => key));
  if (keys.size !== entries.length) return null;
  return Object.fromEntries(entries);
}

export async function handleContact(
  req: ContactRequest,
  deps: ContactDeps,
): Promise<ContactResponse> {
  if (req.method !== "POST") return fail(405, "bad_request");

  const contentType = (req.headers["content-type"] ?? "")
    .split(";")[0]
    .trim()
    .toLowerCase();
  if (
    contentType !== "application/x-www-form-urlencoded" &&
    contentType !== "application/json"
  )
    return fail(415, "bad_request");

  if (Buffer.byteLength(req.bodyText) > MAX_BODY_BYTES)
    return fail(413, "bad_request");

  if (req.headers["origin"] !== new URL(deps.allowedOrigin).origin)
    return fail(400, "bad_request");

  // Toute requête qui a passé les contrôles d'en-tête compte, champ piège compris.
  if (!deps.limiter.allow(req.ip)) return fail(429, "rate_limited");

  const fields = parseFields(contentType, req.bodyText);
  if (!fields) return fail(400, "bad_request");

  // Champ piège : le robot croit avoir réussi, rien n'est envoyé.
  if (typeof fields.website === "string" && fields.website !== "") return ok;

  // Le formulaire classique envoie startedAt en chaîne.
  if (
    typeof fields.startedAt === "string" &&
    /^\d{1,16}$/.test(fields.startedAt)
  )
    fields.startedAt = Number(fields.startedAt);

  const parsed = ContactInputSchema.safeParse(fields);
  if (!parsed.success) return fail(400, "bad_request");

  // Une valeur dans le futur (horloge du visiteur en avance) vaut « absent » : jamais un refus à tort.
  const age = deps.now() - (parsed.data.startedAt ?? Number.NEGATIVE_INFINITY);
  if (age >= 0 && age < MIN_FILL_MS) return fail(400, "bad_request");

  if (!deps.limiter.allowSend()) return fail(429, "rate_limited");

  try {
    const { status } = await deps.postWebhook(
      formatDiscordMessage(parsed.data),
    );
    if (status >= 200 && status < 300) return ok;
  } catch {
    // Le message d'erreur peut contenir l'URL du webhook : on ne le propage pas.
  }
  // Sans attendre : le visiteur n'a pas à patienter pour cette alerte, ni à subir son échec.
  void deps.alertUndelivered?.().catch(() => undefined);
  return fail(503, "unavailable");
}
