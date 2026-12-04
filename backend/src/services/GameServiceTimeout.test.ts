import { clearTimeoutStreak, endGame, getTableView, humanTurn, nextHand, sittingOut, startIfReady, takeAction, timeOut, timeoutStreak } from "./GameService"
import { gameDAO } from "../dao/GameDAO"
import { getTable } from "../dao/TableDAO"
import { finishMatch, insertMatch, insertMatchAction, insertMatchPlayers, nextMatchNumber } from "../dao/MatchDAO"

jest.mock("../dao/MatchDAO")
jest.mock("../dao/TablePlayersDAO")
jest.mock("../dao/TableDAO", () => ({ getTable: jest.fn() }))

const seat = (userId: string, seatNumber: number) => ({ userId, username: userId, seatNumber, stack: 100 })
const table = { id: "t1", name: "Ruby", ante: 1, minimumBet: 2, seats: [seat("a", 0), seat("b", 1)] }

beforeEach(async () => {
  jest.clearAllMocks()
  jest.mocked(nextMatchNumber).mockResolvedValue(1)
  jest.mocked(insertMatch).mockResolvedValue("m1")
  jest.mocked(insertMatchPlayers).mockResolvedValue(undefined)
  jest.mocked(insertMatchAction).mockResolvedValue(undefined)
  jest.mocked(getTable).mockResolvedValue(table as never)
  await startIfReady("t1")
})

afterEach(() => {
  endGame("t1")
  clearTimeoutStreak("t1", "a")
  clearTimeoutStreak("t1", "b")
})

function skipTurn() {
  const turn = humanTurn("t1")
  if (turn) timeOut("t1", turn)
  return turn !== null
}

function turnPlayer() {
  const game = gameDAO.findByTable("t1")!
  return game.players[game.toActIndex!]!.id
}

function skipUntilStreak(player: string, times: number) {
  while (timeoutStreak("t1", player) < times && skipTurn());
}

describe("consecutive turn timeouts", () => {
  it("counts a player out after three timeouts in a row", () => {
    skipUntilStreak("a", 1)
    expect(sittingOut("t1")).not.toContain("a")
    skipUntilStreak("a", 3)
    expect(timeoutStreak("t1", "a")).toBe(3)
    expect(sittingOut("t1")).toContain("a")
  })

  it("resets the count when the player acts themselves", () => {
    skipUntilStreak("a", 2)
    while (turnPlayer() !== "a") skipTurn()
    takeAction(getTableView("t1", "a")!.gameId, "a", { type: "check" })
    expect(timeoutStreak("t1", "a")).toBe(0)
    expect(sittingOut("t1")).not.toContain("a")
  })
})

describe("history at the end of a round", () => {
  it("records the match as soon as the round ends, before any next hand", async () => {
    while (gameDAO.findByTable("t1")!.phase !== "hand-complete") skipTurn()
    expect(finishMatch).toHaveBeenCalledTimes(1)
    jest.mocked(getTable).mockResolvedValue(null)
    await nextHand("t1")
    expect(finishMatch).toHaveBeenCalledTimes(1)
  })
})
