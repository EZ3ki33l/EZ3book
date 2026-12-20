import { describe, expect, test } from "vitest";
import { createRateLimiter } from "../../services/contact/rate-limit.ts";

const HOUR = 3_600_000;

describe("createRateLimiter", () => {
  test("la 6e requête d'une même IP en une heure est refusée, la 6e repasse après une heure", () => {
    let now = 0;
    const limiter = createRateLimiter({
      perIpPerHour: 5,
      globalPerHour: 30,
      now: () => now,
    });
    for (let i = 0; i < 5; i++) expect(limiter.allow("1.1.1.1")).toBe(true);
    expect(limiter.allow("1.1.1.1")).toBe(false);
    // Une autre IP n'est pas touchée.
    expect(limiter.allow("2.2.2.2")).toBe(true);
    now += HOUR + 1;
    expect(limiter.allow("1.1.1.1")).toBe(true);
  });

  test("la limite globale s'applique à toutes les IP", () => {
    const limiter = createRateLimiter({
      perIpPerHour: 5,
      globalPerHour: 30,
      now: () => 0,
    });
    for (let i = 0; i < 30; i++)
      expect(limiter.allow(`10.0.0.${i}`)).toBe(true);
    expect(limiter.allow("10.0.1.1")).toBe(false);
  });

  test("une requête refusée ne consomme pas le quota des autres", () => {
    const limiter = createRateLimiter({
      perIpPerHour: 1,
      globalPerHour: 2,
      now: () => 0,
    });
    expect(limiter.allow("a")).toBe(true);
    expect(limiter.allow("a")).toBe(false);
    expect(limiter.allow("a")).toBe(false);
    expect(limiter.allow("b")).toBe(true);
  });

  test("une fenêtre glissante : les requêtes anciennes sortent une à une", () => {
    let now = 0;
    const limiter = createRateLimiter({
      perIpPerHour: 2,
      globalPerHour: 30,
      now: () => now,
    });
    expect(limiter.allow("a")).toBe(true);
    now = HOUR / 2;
    expect(limiter.allow("a")).toBe(true);
    now = HOUR + 1; // la première est sortie, pas la seconde
    expect(limiter.allow("a")).toBe(true);
    expect(limiter.allow("a")).toBe(false);
  });
});
