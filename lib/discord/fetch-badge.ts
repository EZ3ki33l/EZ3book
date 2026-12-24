import { httpsUrlSchema } from "../schemas/url.ts";
import { DiscordError } from "./fetch-channel.ts";

const cdnUrl = httpsUrlSchema(["cdn.discordapp.com"]);

// Télécharge l'image jointe à un message. Les erreurs ne contiennent jamais l'adresse, qui est signée.
export async function fetchBadge(
  url: string,
  opts: { fetchImpl?: typeof fetch; timeoutMs?: number } = {},
): Promise<Uint8Array> {
  const { fetchImpl = fetch, timeoutMs = 8000 } = opts;
  if (!cdnUrl.safeParse(url).success)
    throw new DiscordError("Unexpected badge host");
  let response: Response;
  try {
    response = await fetchImpl(url, {
      redirect: "error",
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (response.ok) return new Uint8Array(await response.arrayBuffer());
  } catch {
    throw new DiscordError("Badge request failed or timed out");
  }
  throw new DiscordError(
    `Badge: Discord responded with HTTP ${response.status}`,
  );
}
