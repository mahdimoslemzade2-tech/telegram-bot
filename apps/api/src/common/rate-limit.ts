/**
 * Minimal in-memory sliding-window rate limiter.
 * Production: move to Redis (shared across instances) — see G95-IDFE design.
 */
export class RateLimiter {
  private hits = new Map<string, number[]>();

  /** Returns true if the request is allowed. */
  check(key: string, limit: number, windowMs: number): boolean {
    const now = Date.now();
    const list = (this.hits.get(key) ?? []).filter((t) => now - t < windowMs);
    if (list.length >= limit) {
      this.hits.set(key, list);
      return false;
    }
    list.push(now);
    this.hits.set(key, list);
    return true;
  }
}
