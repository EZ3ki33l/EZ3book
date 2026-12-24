import { describe, expect, test } from "vitest";
import type { RawMessage } from "../../lib/discord/fetch-channel.ts";
import { loadDiscordContent } from "../../lib/discord/load-content.ts";

const OWNER = "42";

const project = (slug: string, title = "Titre") =>
  [
    "type: project",
    "version: 1",
    `slug: ${slug}`,
    `titre: ${title}`,
    "source: private",
    "fr: Un projet.",
  ].join("\n");

const message = (
  id: string,
  content: string,
  extra: Partial<RawMessage> = {},
): RawMessage => ({
  id,
  authorId: OWNER,
  isBot: false,
  webhookId: null,
  content,
  timestamp: "2026-12-01T10:00:00.000000+00:00",
  editedTimestamp: null,
  attachments: [],
  ...extra,
});

describe("loadDiscordContent", () => {
  test("entrée vide : rien", () => {
    expect(loadDiscordContent([], OWNER)).toEqual({ items: [], rejected: [] });
  });

  test("auteur autre, bot et webhook ignorés sans rejet", () => {
    const result = loadDiscordContent(
      [
        message("1", project("a"), { authorId: "7" }),
        message("2", project("b"), { isBot: true }),
        message("3", project("c"), { webhookId: "9" }),
        message("4", "n'importe quoi", { authorId: "7" }),
      ],
      OWNER,
    );
    expect(result).toEqual({ items: [], rejected: [] });
  });

  test("message valide accepté, message invalide rejeté avec ses raisons", () => {
    const result = loadDiscordContent(
      [message("1", project("a")), message("2", "pas du tout le format")],
      OWNER,
    );
    expect(result.items.map((i) => i.id)).toEqual(["1"]);
    expect(result.rejected).toHaveLength(1);
    expect(result.rejected[0].messageId).toBe("2");
    expect(result.rejected[0].reasons.length).toBeGreaterThan(0);
  });

  test("message d'abord valide puis modifié en invalide : disparaît du site, apparaît dans le rapport", () => {
    const before = loadDiscordContent([message("1", project("a"))], OWNER);
    expect(before.items).toHaveLength(1);

    const edited = message("1", "type: project\nversion: 1\nslug: A_INVALIDE", {
      editedTimestamp: "2026-12-02T10:00:00.000000+00:00",
    });
    const after = loadDiscordContent([edited], OWNER);
    expect(after.items).toEqual([]);
    expect(after.rejected.map((r) => r.messageId)).toEqual(["1"]);
  });

  test("tri par date décroissante", () => {
    const result = loadDiscordContent(
      [
        message("1", project("ancien"), {
          timestamp: "2026-11-01T10:00:00.000000+00:00",
        }),
        message("2", project("recent"), {
          timestamp: "2026-12-05T10:00:00.000000+00:00",
        }),
        message("3", project("milieu"), {
          timestamp: "2026-11-20T10:00:00.000000+00:00",
        }),
      ],
      OWNER,
    );
    expect(result.items.map((i) => i.id)).toEqual(["2", "3", "1"]);
  });

  test("même slug : le plus récent gagne, l'autre est rejeté (duplicate slug)", () => {
    const result = loadDiscordContent(
      [
        message("1", project("meme"), {
          timestamp: "2026-11-01T10:00:00.000000+00:00",
        }),
        message("2", project("meme"), {
          timestamp: "2026-12-01T10:00:00.000000+00:00",
        }),
      ],
      OWNER,
    );
    expect(result.items.map((i) => i.id)).toEqual(["2"]);
    expect(result.rejected).toEqual([
      { messageId: "1", reasons: ["duplicate slug: meme"] },
    ]);
  });

  test("image jointe à une certification : badge ; autre format ou trop lourde : rejet", () => {
    const certification =
      "type: certification\nversion: 1\ntitre: T\norganisme: O\ndate: 2026-11\nlien: https://www.credly.com/badges/abc\nfr: Texte.";
    const png = {
      url: "https://cdn.discordapp.com/attachments/1/2/badge.png",
      contentType: "image/png",
      size: 1_000_000,
    };
    const result = loadDiscordContent(
      [
        message("1", certification, { attachments: [png] }),
        message("2", certification),
        message("3", certification, {
          attachments: [{ ...png, contentType: "image/svg+xml" }],
        }),
        message("4", certification, {
          attachments: [{ ...png, size: 1_000_001 }],
        }),
        message("5", project("a"), { attachments: [png] }),
      ],
      OWNER,
    );
    expect(
      result.items.map((i) => [i.id, i.type === "certification" && i.badge]),
    ).toEqual([
      ["1", true],
      ["2", undefined],
      ["5", false],
    ]);
    expect(result.rejected.map((r) => r.messageId)).toEqual(["3", "4"]);
  });
});
