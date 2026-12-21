const HOUR = 3_600_000;

// Fenêtre glissante d'une heure, en mémoire : un redémarrage remet tout à zéro (acceptable ici).
export function createRateLimiter(opts: {
  perIpPerHour: number;
  globalPerHour: number;
  now(): number;
}): { allow(ip: string): boolean } {
  const perIp = new Map<string, number[]>();
  let global: number[] = [];
  const recent = (times: number[], now: number) =>
    times.filter((t) => t > now - HOUR);

  return {
    allow(ip) {
      const now = opts.now();
      global = recent(global, now);
      // Balayage des IP expirées pour que la map reste bornée sous un flot d'adresses distinctes.
      if (perIp.size > 5000)
        for (const [key, times] of perIp)
          if (recent(times, now).length === 0) perIp.delete(key);
      const mine = recent(perIp.get(ip) ?? [], now);
      if (
        mine.length >= opts.perIpPerHour ||
        global.length >= opts.globalPerHour
      ) {
        perIp.set(ip, mine);
        return false;
      }
      mine.push(now);
      global.push(now);
      perIp.set(ip, mine);
      return true;
    },
  };
}
