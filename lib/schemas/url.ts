import { z } from "zod";

const MAX_URL_LENGHT = 2048;

export function httpsUrlSchema(
  allowedHosts: readonly string[] | "any",
): z.ZodType<string> {
  const hosts =
    allowedHosts === "any"
      ? null
      : allowedHosts.map((host) => host.toLowerCase());

  return z
    .string()
    .max(MAX_URL_LENGHT)
    .refine(
      (value) => {
        if (/[\s\p{Cc}]/u.test(value) || !URL.canParse(value)) return false;
        const url = new URL(value);
        return (
          url.protocol === "https:" &&
          url.username === "" &&
          url.password === "" &&
          url.port === "" &&
          (hosts === null || hosts.includes(url.hostname))
        );
      },
      { error: "URL https non autorisée" },
    );
}
