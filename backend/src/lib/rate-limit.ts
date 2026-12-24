import { tooManyRequests } from "#lib/errors";

/**
 * Limiteur à fenêtre fixe en mémoire. Suffisant tant qu'il n'y a qu'une instance du
 * backend ; passer à un stockage partagé (Redis, Postgres) avant d'en lancer plusieurs.
 */
export function createRateLimiter({ max, windowMs }: { max: number; windowMs: number }) {
  const hits = new Map<string, { count: number; resetAt: number }>();

  return {
    consume(key: string) {
      const now = Date.now();
      if (hits.size > 10_000) for (const [k, v] of hits) if (v.resetAt <= now) hits.delete(k);
      const entry = hits.get(key);
      if (!entry || entry.resetAt <= now) {
        hits.set(key, { count: 1, resetAt: now + windowMs });
        return;
      }
      entry.count += 1;
      if (entry.count > max) throw tooManyRequests();
    },
    reset(key: string) {
      hits.delete(key);
    },
  };
}
