import { AD_WATCH_SECONDS } from "../../../shared/Rules"

const watching = new Map<string, { adId: string; startedAt: number }>()

export function startWatch(userId: string, adId: string) {
  const now = Date.now()
  if (watching.size > 500) {
    for (const [id, entry] of watching) {
      if (now - entry.startedAt > 3_600_000) watching.delete(id)
    }
  }
  watching.set(userId, { adId, startedAt: now })
}

export function finishWatch(userId: string, adId: string): boolean {
  const watch = watching.get(userId)
  if (!watch || watch.adId !== adId || Date.now() - watch.startedAt < AD_WATCH_SECONDS * 1000) return false
  watching.delete(userId)
  return true
}
