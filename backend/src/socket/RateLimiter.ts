/* allows at most `limit` hits per key in any `windowMs` window (a sliding window)
   `now` can be swapped out so tests don't have to wait */
export class RateLimiter {
  private hits = new Map<string, number[]>()

  constructor(
    private limit: number,
    private windowMs: number,
    private now: () => number = Date.now,
  ) {}

  allow(key: string): boolean {
    const now = this.now()
    const cutoff = now - this.windowMs
    if (this.hits.size > 500) {
      for (const [k, times] of this.hits) {
        const active = times.filter((t) => t > cutoff)
        if (active.length === 0) this.hits.delete(k)
        else this.hits.set(k, active)
      }
    }
    const recent = (this.hits.get(key) ?? []).filter((time) => time > cutoff)
    const allowed = recent.length < this.limit
    if (allowed) recent.push(now)
    if (recent.length > 0) this.hits.set(key, recent)
    else this.hits.delete(key)
    return allowed
  }

  forget(key: string) {
    this.hits.delete(key)
  }
}