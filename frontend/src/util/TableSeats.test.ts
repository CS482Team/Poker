import { buildSeats, findLivePlayer, getLeaveLossSummary } from "@/util/TableSeats"
import type { PlayerView } from "@shared/PlayerView"
import type { Table } from "@shared/Table"

const baseTable: Table = {
  id: "t1",
  name: "Test Table",
  hostId: "u1",
  status: 1,
  variant: "five_card_draw",
  buyIn: 100,
  minimumBet: 5,
  ante: 1,
  maxPlayers: 4,
  botCount: 1,
  chatEnabled: false,
  turnTimerEnabled: false,
  seats: [{ userId: "u1", username: "Alex", seatNumber: 0, stack: 100 }],
}

describe("TableSeats", () => {
  it("does not mark departed human players as bots", () => {
    const view = {
      gameId: "g1",
      tableId: "t1",
      phase: "betting-1",
      pot: 12,
      handNumber: 1,
      dealerSeat: 0,
      toActSeat: 0,
      round: null,
      you: { seat: 0, hand: [], legalActions: [] },
      players: [
        { seat: 0, id: "u1", name: "Alex", stack: 95, status: "active", betThisRound: 5, lastAction: null, cardCount: 5, isBot: false },
        { seat: 1, id: "u2", name: "Maya", stack: 99, status: "folded", betThisRound: 1, lastAction: "fold", cardCount: 5, isBot: false, left: true },
        { seat: 2, id: "bot-0", name: "Bot", stack: 99, status: "active", betThisRound: 1, lastAction: null, cardCount: 5, isBot: true },
      ],
      winners: [],
      winnings: {},
    } as unknown as PlayerView

    const seats = buildSeats(baseTable, view)
    expect(seats.find((s) => s.userId === "u2")?.isBot).toBe(false)
    expect(seats.find((s) => s.userId === "bot-0")?.isBot).toBe(true)
  })

  it("treats rejoined leaver as spectating in live lookup", () => {
    const tableWithRejoined: Table = {
      ...baseTable,
      seats: [
        { userId: "u1", username: "Alex", seatNumber: 0, stack: 100 },
        { userId: "u2", username: "Maya", seatNumber: 1, stack: 100 },
      ],
    }
    const view = {
      players: [
        { seat: 1, id: "u2", name: "Maya", stack: 50, status: "folded", betThisRound: 0, lastAction: null, cardCount: 5, isBot: false, left: true },
      ],
    } as unknown as PlayerView

    expect(findLivePlayer(view, tableWithRejoined.seats, "u2")).toBeUndefined()
  })

  it("calculates exact immediate loss during an active round", () => {
    const view = {
      phase: "betting-1",
      pot: 35,
      you: { seat: 0, hand: [], legalActions: [] },
      players: [{ seat: 0, id: "u1", name: "Alex", stack: 85, contributed: 15 }],
    } as unknown as PlayerView

    expect(getLeaveLossSummary(baseTable, view, "u1")).toEqual({
      inActiveRound: true,
      contributed: 15,
      potAtRisk: 35,
    })
  })
})
