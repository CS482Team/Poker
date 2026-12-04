export const DISCONNECT_GRACE = 45000

const missingSince = new Map<string, number>()

function key(tableId: string, userId: string) {
  return `${tableId}:${userId}`
}

export function forgetPresence(tableId: string, userId: string) {
  missingSince.delete(key(tableId, userId))
}

export function droppedPlayers(
  tableId: string,
  seatedIds: string[],
  connectedIds: Set<string>,
  grace = DISCONNECT_GRACE,
  now = Date.now(),
): string[] {
  const dropped: string[] = []
  for (const userId of seatedIds) {
    if (connectedIds.has(userId)) {
      forgetPresence(tableId, userId)
      continue
    }
    const since = missingSince.get(key(tableId, userId))
    if (since === undefined) missingSince.set(key(tableId, userId), now)
    else if (now - since >= grace) {
      forgetPresence(tableId, userId)
      dropped.push(userId)
    }
  }
  return dropped
}
