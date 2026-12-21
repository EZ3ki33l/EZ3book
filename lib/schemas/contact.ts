import z from "zod";
import { boundedText } from "./text.ts";

export const ContactInputSchema = z.strictObject({
  name: boundedText(1, 80, { multiline: false }),
  email: z.email().max(254),
  message: boundedText(10, 1500, { multiline: true }),
  website: z.literal(""),
  startedAt: z.number().int().nonnegative().optional(),
  lang: z.enum(["fr", "en"]),
});
