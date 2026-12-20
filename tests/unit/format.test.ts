import { expect, test } from "vitest";
import { formatMonth } from "../../lib/i18n/format.ts";

test("formatMonth suit la langue, sans décalage de fuseau", () => {
  expect(formatMonth("2026-11", "fr")).toBe("novembre 2026");
  expect(formatMonth("2026-11", "en")).toBe("November 2026");
  expect(formatMonth("2026-01", "en")).toBe("January 2026");
});
