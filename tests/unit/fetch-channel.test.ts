import { describe, expect, test } from "vitest";
import {
  DiscordError,
  fetchChannelMessages,
} from "../../lib/discord/fetch-channel.ts";

const TOKEN = "SECRET-TOKEN-xyz";
const CHANNEL = "111222333444555666";

const message = (n: number, extra: Record<string, unknown> = {}) => ({
  id: String(1000 - n),
  author: { id: "42" },
  content: `message ${n}`,
  timestamp: "2026-12-01T10:00:00.000000+00:00",
  edited_timestamp: null,
  webhook_id: undefined,
  ...extra,
});
const page = (from: number, count: number) =>
  Array.from({ length: count }, (_, i) => message(from + i));

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status });

// Rejoue des réponses dans l'ordre et garde les requêtes reçues.
const scripted = (...responses: Response[]) => {
  const calls: { url: string; init?: RequestInit }[] = [];
  const fetchImpl = (async (url: string, init?: RequestInit) => {
    calls.push({ url, init });
    const next = responses.shift();
    if (!next) throw new Error("réponse imprévue");
    return next;
  }) as unknown as typeof fetch;
  return { fetchImpl, calls };
};

const run = (fetchImpl: typeof fetch, extra = {}) =>
  fetchChannelMessages({
    token: TOKEN,
    channelId: CHANNEL,
    fetchImpl,
    ...extra,
  });

describe("fetchChannelMessages", () => {
  test("deux pages de 100 puis une page vide : 200 messages au plus", async () => {
    const { fetchImpl, calls } = scripted(
      json(page(0, 100)),
      json(page(100, 100)),
      json([]),
    );
    const messages = await run(fetchImpl);
    expect(messages).toHaveLength(200);
    expect(calls[0].url).toContain("limit=100");
    expect(calls[1].url).toContain(`before=901`);
  });

  test("s'arrête à maxMessages", async () => {
    const { fetchImpl, calls } = scripted(
      json(page(0, 100)),
      json(page(100, 100)),
    );
    const messages = await run(fetchImpl, { maxMessages: 150 });
    expect(messages).toHaveLength(150);
    expect(calls[1].url).toContain("limit=50");
  });

  test("envoie l'en-tête Bot et n'appelle que l'API Discord", async () => {
    const { fetchImpl, calls } = scripted(json([]));
    await run(fetchImpl);
    expect(calls[0].url).toMatch(
      new RegExp(
        `^https://discord\\.com/api/v10/channels/${CHANNEL}/messages\\?`,
      ),
    );
    expect(new Headers(calls[0].init?.headers).get("authorization")).toBe(
      `Bot ${TOKEN}`,
    );
  });

  test("salon vide : [] sans erreur", async () => {
    expect(await run(scripted(json([])).fetchImpl)).toEqual([]);
  });

  test("auteur bot marqué isBot, champs renommés", async () => {
    const [bot, human] = await run(
      scripted(
        json([
          message(0, {
            author: { id: "7", bot: true },
            webhook_id: "9",
            edited_timestamp: "2026-12-02T10:00:00+00:00",
            attachments: [
              {
                id: "5",
                filename: "badge.png",
                url: "https://cdn.discordapp.com/attachments/1/5/badge.png?ex=1",
                content_type: "image/png",
                size: 1234,
              },
            ],
          }),
          message(1),
        ]),
      ).fetchImpl,
    );
    expect(bot).toEqual({
      id: "1000",
      authorId: "7",
      isBot: true,
      webhookId: "9",
      content: "message 0",
      timestamp: "2026-12-01T10:00:00.000000+00:00",
      editedTimestamp: "2026-12-02T10:00:00+00:00",
      attachments: [
        {
          url: "https://cdn.discordapp.com/attachments/1/5/badge.png?ex=1",
          contentType: "image/png",
          size: 1234,
        },
      ],
    });
    expect(human.attachments).toEqual([]);
    expect(human.isBot).toBe(false);
    expect(human.webhookId).toBeNull();
  });

  for (const status of [401, 429, 500]) {
    test(`HTTP ${status} lève DiscordError sans le jeton`, async () => {
      const error = await run(
        scripted(json({ message: TOKEN }, status)).fetchImpl,
      ).catch((e) => e);
      expect(error).toBeInstanceOf(DiscordError);
      expect(error.message).toContain(String(status));
      expect(error.message).not.toContain(TOKEN);
    });
  }

  test("délai dépassé lève DiscordError", async () => {
    const hang = ((_url: string, init?: RequestInit) =>
      new Promise((_resolve, reject) => {
        init?.signal?.addEventListener("abort", () =>
          reject(init.signal?.reason),
        );
      })) as unknown as typeof fetch;
    const error = await run(hang, { timeoutMs: 20 }).catch((e) => e);
    expect(error).toBeInstanceOf(DiscordError);
    expect(error.message).not.toContain(TOKEN);
  });

  test("erreur réseau lève DiscordError sans détail", async () => {
    const boom = (async () => {
      throw new Error(`connexion refusée ${TOKEN}`);
    }) as unknown as typeof fetch;
    const error = await run(boom).catch((e) => e);
    expect(error).toBeInstanceOf(DiscordError);
    expect(error.message).not.toContain(TOKEN);
  });

  test("JSON qui n'est pas un tableau lève", async () => {
    await expect(
      run(scripted(json({ message: "x" })).fetchImpl),
    ).rejects.toThrow(DiscordError);
  });

  test("message mal formé lève", async () => {
    await expect(run(scripted(json([{ id: 1 }])).fetchImpl)).rejects.toThrow(
      DiscordError,
    );
  });

  test("identifiant de salon non numérique refusé avant tout appel", async () => {
    const { fetchImpl, calls } = scripted(json([]));
    await expect(
      fetchChannelMessages({
        token: TOKEN,
        channelId: "../users/@me",
        fetchImpl,
      }),
    ).rejects.toThrow(DiscordError);
    expect(calls).toHaveLength(0);
  });
});
