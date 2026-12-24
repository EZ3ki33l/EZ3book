import { expect, test } from "vitest";
import { fetchBadge } from "../../lib/discord/fetch-badge.ts";
import { DiscordError } from "../../lib/discord/fetch-channel.ts";

const URL_OK = "https://cdn.discordapp.com/attachments/1/2/badge.png?hm=SECRET";
const answer = (response: () => Response) =>
  (async () => response()) as unknown as typeof fetch;

test("renvoie les octets de l'image", async () => {
  const fetchImpl = answer(() => new Response(new Uint8Array([1, 2])));
  expect([...(await fetchBadge(URL_OK, { fetchImpl }))]).toEqual([1, 2]);
});

test("hôte autre que le CDN Discord refusé avant tout appel", async () => {
  let calls = 0;
  const fetchImpl = answer(() => {
    calls++;
    return new Response("");
  });
  await expect(
    fetchBadge("https://exemple.fr/badge.png", { fetchImpl }),
  ).rejects.toThrow(DiscordError);
  expect(calls).toBe(0);
});

test.each([
  ["HTTP 404", () => new Response("", { status: 404 })],
  [
    "erreur réseau",
    () => {
      throw new Error(URL_OK);
    },
  ],
])("%s : DiscordError sans l'adresse signée", async (_name, response) => {
  const error = await fetchBadge(URL_OK, { fetchImpl: answer(response) }).catch(
    (e) => e,
  );
  expect(error).toBeInstanceOf(DiscordError);
  expect(error.message).not.toContain("SECRET");
});
