// Liste les messages Discord acceptés et rejetés. Sortie 1 s'il y a au moins un rejet.
import { fetchChannelMessages } from "../lib/discord/fetch-channel.ts";
import { loadDiscordContent } from "../lib/discord/load-content.ts";

const NAMES = ["DISCORD_BOT_TOKEN", "DISCORD_CHANNEL_ID", "DISCORD_OWNER_ID"];
// Uniquement les noms manquants : les valeurs peuvent être des secrets.
// eslint-disable-next-line security/detect-object-injection -- noms tirés de la constante NAMES ci-dessus
const missing = NAMES.filter((name) => !process.env[name]);
if (missing.length > 0) {
  console.error(`Variables manquantes : ${missing.join(", ")}`);
  process.exit(2);
}

const messages = await fetchChannelMessages({
  token: process.env.DISCORD_BOT_TOKEN!,
  channelId: process.env.DISCORD_CHANNEL_ID!,
});
const { items, rejected } = loadDiscordContent(
  messages,
  process.env.DISCORD_OWNER_ID!,
);

console.log(`${messages.length} message(s) lu(s)`);
console.log(`\nAcceptés (${items.length}) :`);
for (const item of items) {
  const label = item.type === "project" ? item.slug : item.title;
  console.log(`  ${item.id}  ${item.type}  ${label}`);
}
console.log(`\nRejetés (${rejected.length}) :`);
for (const r of rejected) {
  console.log(`  ${r.messageId}`);
  for (const reason of r.reasons) console.log(`    - ${reason}`);
}
process.exit(rejected.length > 0 ? 1 : 0);
