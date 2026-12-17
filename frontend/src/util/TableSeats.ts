import type { PlayerView, PublicPlayer } from "@shared/PlayerView"
import type { Seat, Table } from "@shared/Table"

export type TableSeat = Seat & { isBot?: boolean; left?: boolean }

export function buildSeats(table: Table | null, view: PlayerView | null): TableSeat[] {
  const tableSeats = table?.seats ?? []
  const openSeats = Array.from({ length: table?.maxPlayers ?? 0 }, (_, n) => n).filter(
    (n) => !tableSeats.some((s) => s.seatNumber === n),
  )
  const extraSeats: TableSeat[] = []
  let openIdx = 0
  for (const p of view?.players ?? []) {
    if (tableSeats.some((s) => s.userId === p.id)) continue
    const seatNumber = openSeats[openIdx++]
    if (seatNumber === undefined) continue
    extraSeats.push({
      userId: p.id,
      username: p.name,
      seatNumber,
      stack: p.stack,
      isBot: p.isBot ?? p.id.startsWith("bot-"),
      left: p.left ?? false,
    })
  }
  return [...tableSeats, ...extraSeats]
}

export function findLivePlayer(view: PlayerView | null, tableSeats: Seat[], userId: string): PublicPlayer | undefined {
  const isSeated = tableSeats.some((s) => s.userId === userId)
  return view?.players.find((p) => p.id === userId && (!p.left || !isSeated))
}

export interface LeaveLossSummary {
  inActiveRound: boolean
  contributed: number
  potAtRisk: number
}

export function getLeaveLossSummary(table: Table | null, view: PlayerView | null, userId: string): LeaveLossSummary {
  const inActiveRound = Boolean(view && view.phase !== "hand-complete" && view.you.seat >= 0)
  if (!inActiveRound || !view) {
    return { inActiveRound: false, contributed: 0, potAtRisk: 0 }
  }
  const myLive = view.players[view.you.seat]
  const mySeat = table?.seats.find((s) => s.userId === userId)
  const contributed = myLive?.contributed ?? (mySeat && myLive ? Math.max(0, mySeat.stack - myLive.stack) : 0)
  return {
    inActiveRound: true,
    contributed,
    potAtRisk: view.pot,
  }
}
