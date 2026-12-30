const HOUR = 3_600_000;

// Fenêtre glissante d'une heure, en mémoire : un redémarrage remet tout à zéro (acceptable ici).
export function createRateLimiter(opts: {
  perIpPerHour: number;
  globalPerHour: number;
  now(): number;
}): { allow(ip: string): boolean; allowSend(): boolean } {
  const perIp = new Map<string, number[]>();
  let global: number[] = [];
  const recent = (times: number[], now: number) =>
    times.filter((t) => t > now - HOUR);

  return {
    // Toute requête : limite par adresse.
    allow(ip) {
      const now = opts.now();
      // Efface les IP expirées à chaque requête : aucune n'est gardée sans raison (mentions légales), et la map
      // reste bornée sous un flot d'adresses distinctes.
      for (const [key, times] of perIp)
        if (recent(times, now).length === 0) perIp.delete(key);
      const mine = recent(perIp.get(ip) ?? [], now);
      perIp.set(ip, mine);
      if (mine.length >= opts.perIpPerHour) return false;
      mine.push(now);
      return true;
    },
    // Limite commune, pour les seuls messages prêts à partir : des requêtes invalides ne bloquent personne d'autre.
    allowSend() {
      const now = opts.now();
      global = recent(global, now);
      if (global.length >= opts.globalPerHour) return false;
      global.push(now);
      return true;
    },
  };
}
