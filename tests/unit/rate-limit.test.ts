import { describe, expect, test, vi } from "vitest";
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

  test("une IP expirée est effacée dès la requête suivante, même d'une autre IP", () => {
    let now = 0;
    const limiter = createRateLimiter({
      perIpPerHour: 5,
      globalPerHour: 30,
      now: () => now,
    });
    const erased = vi.spyOn(Map.prototype, "delete");
    limiter.allow("1.1.1.1");
    limiter.allow("2.2.2.2");
    expect(erased).not.toHaveBeenCalled();
    now = HOUR + 1;
    limiter.allow("2.2.2.2");
    expect(erased).toHaveBeenCalledWith("1.1.1.1");
    erased.mockRestore();
  });

  test("la limite globale porte sur les envois, pas sur les requêtes", () => {
    const limiter = createRateLimiter({
      perIpPerHour: 5,
      globalPerHour: 2,
      now: () => 0,
    });
    for (let i = 0; i < 10; i++)
      expect(limiter.allow(`10.0.0.${i}`)).toBe(true);
    expect(limiter.allowSend()).toBe(true);
    expect(limiter.allowSend()).toBe(true);
    expect(limiter.allowSend()).toBe(false);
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
