import { createGame, startHand } from "../game/Dealer"
import type { Card, Rng } from "../../../shared/Card"
import type { GameState, PlayerId, PlayerState, Result, SeatInput, StartError, TableConfig } from "../../../shared/GameState"
import type { PlayerView } from "../../../shared/PlayerView"
import type { Table } from "../../../shared/Table"
import { getTable } from "../dao/TableDAO"
import { finishMatch, insertMatch, insertMatchAction, insertMatchPlayers, nextMatchNumber } from "../dao/MatchDAO"
import { gameDAO } from "../dao/GameDAO"
import { applyAction, getLegalActions } from "../game/Betting"
import type { ActionError } from "../game/Betting"
import type { PlayerAction } from "../../../shared/Actions"
import { applyDraw } from "../game/Drawer"
import type { DrawError } from "../game/Drawer"
import { returnScore, scoreHands, setRanks } from "../game/Ender"
import { isInHand, isPlayersTurn } from "../game/Turn"
import { updateStack } from "../dao/TablePlayersDAO"
import { botDiscard, botBet } from "../game/Bot"

const botNames: string[] = ["NormalPete", "MrBigTime", "QueenOHearts", "UnsaidBot", "U", "JohnnyChristmas", "HowDoIPlay", "PokerFace", "Taks", "McBot"]


const HAND_NAMES = ["", "High Card", "Pair", "Two Pair", "Three of a Kind", "Straight", "Flush", "Full House", "Four of a Kind", "Straight Flush", "Royal Flush"]

const matches = new Map<string, { matchId: string; stacks: number[]; dealt: Card[][] }>()
const votes = new Map<string, { voters: Set<PlayerId>; needed: number; readyAt: number }>()
const turnDeadlines = new Map<string, number>()
const starting = new Set<string>()
const leavers = new Map<string, Set<PlayerId>>()
const timeoutStreaks = new Map<string, number>()

export const TIMEOUT_LIMIT = 3

function streakKey(tableId: string, playerId: PlayerId) {
  return `${tableId}:${playerId}`
}

export function timeoutStreak(tableId: string, playerId: PlayerId): number {
  return timeoutStreaks.get(streakKey(tableId, playerId)) ?? 0
}

export function clearTimeoutStreak(tableId: string, playerId: PlayerId) {
  timeoutStreaks.delete(streakKey(tableId, playerId))
}

export function sittingOut(tableId: string, limit = TIMEOUT_LIMIT): PlayerId[] {
  const game = gameDAO.findByTable(tableId)
  if (!game) return []
  return game.players.filter(p => !p.botFlag && timeoutStreak(tableId, p.id) >= limit).map(p => p.id)
}

// Table settings from the database → the engine's config
export function configForTable(table: Pick<Table, "ante" | "minimumBet">): TableConfig {
  return {
    ante: table.ante,
    minBet: Math.max(1, table.minimumBet), // the column defaults to 0; a bet must be at least 1 chip
  }
}

// Creates a game at a table, deals the first hand, keeps it in the game store,
// and saves the match rows.
export async function startGame(table: Pick<Table, "id" | "name" | "ante" | "minimumBet">, seats: SeatInput[], rng?: Rng): Promise<Result<GameState, StartError>> {
  const created = createGame(table.id, seats, configForTable(table))
  if (!created.ok) return created
  const started = startHand(created.value, rng)
  if (!started.ok) return started
  
  const game = started.value
  gameDAO.save(game)


  const matchNumber = await nextMatchNumber(table.id)
  const matchId = await insertMatch({ tableId: table.id, tableName: table.name, matchNumber, pot: game.pot, dealerSeat: game.dealerIndex })
  await insertMatchPlayers(matchId, game.players.map((p, seat) => ({
    seatNumber: seat,
    userId: p.botFlag ? null : p.id,
    botName: p.botFlag ? p.name : null,
    dealt: p.hand,
  })))
  matches.set(game.id, { matchId, stacks: game.players.map(p => p.stack + p.totalContributed), dealt: game.players.map(p => p.hand) })

  return { ok: true, value: game }

}

export function getTableView(tableId: string, userId: PlayerId): PlayerView | null {
  const game = gameDAO.findByTable(tableId)
  return game ? toPlayerView(game, userId) : null
}

function toPlayerView(game: GameState, playerId: PlayerId): PlayerView | null {
  const leftSet = leavers.get(game.id)
  const hasLeft = leftSet?.has(playerId) ?? false
  const seat = hasLeft ? -1 : game.players.findIndex(p => p.id === playerId)
  const me = seat >= 0 ? game.players[seat] : undefined

  return {
    gameId: game.id,
    tableId: game.tableId,
    phase: game.phase,
    pot: game.pot,
    handNumber: game.handNumber,
    dealerSeat: game.dealerIndex,
    toActSeat: game.toActIndex,
    round: game.round,
    you: { seat, hand: me?.hand ?? [], legalActions: me ? getLegalActions(game, playerId) : [] },
    players: game.players.map((p, i) => ({
      seat: i,
      id: p.id,
      name: p.name,
      stack: p.stack,
      status: p.status,
      betThisRound: p.betThisRound,
      lastAction: p.lastAction ?? null,
      cardCount: p.hand.length,
      cards: showsCards(game) && p.hand.length > 0 ? p.hand : null,
      handName: showsCards(game) && p.hand.length > 0 ? handName(p) : null,
      isBot: p.botFlag === true,
      left: leftSet?.has(p.id) ?? false,
      contributed: p.totalContributed,
    })),
    winners: game.winners,
    winnings: game.winnings,
    playAgain: voteView(game.tableId, playerId),
    turnEndsAt: turnDeadlines.get(game.tableId) ?? null,
    serverTime: Date.now(),
  }
}

function handName(p: PlayerState) {
  const copy = { ...p }
  const [suits, ranks] = setRanks(copy)
  return HAND_NAMES[returnScore(copy, ranks, suits)] ?? null
}

function showsCards(game: GameState) {
  return game.phase === "showdown" || game.phase === "hand-complete"
}

function voteView(tableId: string, playerId: PlayerId) {
  const vote = votes.get(tableId)
  return vote ? { votes: vote.voters.size, needed: vote.needed, voted: vote.voters.has(playerId), readyAt: vote.readyAt } : null
}

export function openVote(tableId: string, needed: number, readyAt: number) {
  votes.set(tableId, { voters: new Set(), needed, readyAt })
}

export function setVoteNeeded(tableId: string, needed: number) {
  const vote = votes.get(tableId)
  if (vote) vote.needed = needed
}

// Anyone seated at the table can vote, including someone who sat down after the deal,
// since they count toward `needed` too; spectators without a seat can't
export async function voteToPlayAgain(gameId: string, playerId: PlayerId): Promise<string | null> {
  const game = gameDAO.get(gameId)
  if (!game || !votes.has(game.tableId)) return null
  const table = await getTable(game.tableId)
  const vote = votes.get(game.tableId) // re-read: the vote may have closed while the table loaded
  if (!vote || !table?.seats.some(s => s.userId === playerId)) return null
  vote.voters.add(playerId)
  return game.tableId
}

export function voteWon(tableId: string, now = Date.now()): boolean {
  const vote = votes.get(tableId)
  return !!vote && now >= vote.readyAt && vote.voters.size >= vote.needed
}

export function hasVote(tableId: string): boolean {
  return votes.has(tableId)
}

export function closeVote(tableId: string) {
  votes.delete(tableId)
}

export function setTurnDeadline(tableId: string, at: number | null) {
  if (at === null) turnDeadlines.delete(tableId)
  else turnDeadlines.set(tableId, at)
}

export function humanTurn(tableId: string): string | null {
  const game = gameDAO.findByTable(tableId)
  if (!game || game.toActIndex === null) return null
  const player = game.players[game.toActIndex]
  if (!player || player.botFlag) return null
  return `${game.id}:${game.phase}:${game.toActIndex}:${game.round?.currentBet ?? 0}`
}

export function timeOut(tableId: string, turn: string): GameState | null {
  const game = gameDAO.findByTable(tableId)
  if (!game || humanTurn(tableId) !== turn) return null
  const player = game.players[game.toActIndex!]!
  const streak = timeoutStreak(tableId, player.id)
  const canCheck = getLegalActions(game, player.id).some(a => a.type === "check")
  const result = game.phase === "draw"
    ? drawCards(game.id, player.id, [])
    : takeAction(game.id, player.id, { type: canCheck ? "check" : "fold" })
  if (!result.ok) return null
  timeoutStreaks.set(streakKey(tableId, player.id), streak + 1)
  return result.value
}

// Bots for the table: last hand's bots keep their chips and names; new ones get a buy-in and a name not already used
function makeBots(table: Table, lastBots: SeatInput[]): SeatInput[] {
  const count = Math.min(table.botCount, table.maxPlayers - table.seats.length)
  const names = botNames.filter(n => !lastBots.some(b => b.name === n)).sort(() => Math.random() - 0.5)
  return Array.from({ length: count }, (_, i) =>
    lastBots[i] ?? { id: `bot-${i}`, name: names[i - lastBots.length]!, stack: table.buyIn, botFlag: true })
}

export async function startIfReady(tableId: string, lastOrder: PlayerId[] = [], lastBots: SeatInput[] = []): Promise<PlayerId[] | null> {
  if (gameDAO.findByTable(tableId) || starting.has(tableId)) return null
  starting.add(tableId)
  try {
    const table = await getTable(tableId)
    if (!table || table.seats.length === 0) return null

    const seats: SeatInput[] = [...table.seats]
      .sort((a, b) => a.seatNumber - b.seatNumber)
      .map(s => ({ id: s.userId, name: s.username, stack: s.stack, botFlag: false }))
    seats.push(...makeBots(table, lastBots))
    const nextDealer = lastOrder.find(id => seats.some(s => s.id === id))
    const dealer = Math.max(0, seats.findIndex(s => s.id === nextDealer))
    const started = await startGame(table, [...seats.slice(dealer), ...seats.slice(0, dealer)])
    return started.ok ? seats.map(s => s.id) : null
  } finally {
    starting.delete(tableId)
  }
}

export async function nextHand(tableId: string): Promise<PlayerId[]> {
  const game = gameDAO.findByTable(tableId)
  if (!game || game.phase !== "hand-complete") return []
  const left = leavers.get(game.id)
  await Promise.all(game.players.filter(p => !p.botFlag && !left?.has(p.id)).map(p => updateStack(tableId, p.id, p.stack)))
  const bots = game.players.filter(p => p.botFlag && p.stack > 0)
    .map(p => ({ id: p.id, name: p.name, stack: p.stack, botFlag: true }))
  const order = [...game.players.slice(game.dealerIndex + 1), ...game.players.slice(0, game.dealerIndex + 1)].map(p => p.id)
  await saveResult(game)
  endGame(tableId)
  return (await startIfReady(tableId, order, bots)) ?? game.players.map(p => p.id)
}

async function saveResult(game: GameState) {
  const match = matches.get(game.id)
  if (!match) return
  matches.delete(game.id)
  const results = game.players.map((p, seat) => ({
    seatNumber: seat,
    netResult: p.stack - match.stacks[seat]!,
    handRank: HAND_NAMES[p.winCond] || null,
    dealt: match.dealt[seat]!,
    final: p.hand,
  }))
  const pot = game.players.reduce((sum, p) => sum + p.totalContributed, 0)
  const winner = game.players.find(p => p.id === game.winners[0])
  await finishMatch(match.matchId, winner && !winner.botFlag ? winner.id : null, pot, results)
}

export function leaveGame(tableId: string, playerId: PlayerId): GameState | null {
  const found = gameDAO.findByTable(tableId)
  clearTimeoutStreak(tableId, playerId)
  if (found) leavers.set(found.id, (leavers.get(found.id) ?? new Set()).add(playerId))
  if (!found || found.phase === "hand-complete") return found

  let game: GameState = found
  while (isPlayersTurn(game, playerId)) {
    const drawing = game.phase === "draw"
    const result = drawing ? applyDraw(game, playerId, []) : applyAction(game, playerId, { type: "fold" })
    if (!result.ok) break
    logMove(game, result.value, playerId, drawing ? "draw" : "fold", drawing ? 0 : null)
    game = result.value
  }
  logMove(game, game, playerId, "left")
  const me = game.players.find(p => p.id === playerId)
  if (me && isInHand(me)) me.status = "folded"
  if (game.phase !== "showdown" && game.players.filter(isInHand).length <= 1) {
    game = { ...game, phase: "showdown", round: null, toActIndex: null }
  }
  game = finishIfShowdown(game)
  gameDAO.save(game)
  return game

}

export function endGame(tableId: string) {
  const game = gameDAO.findByTable(tableId)
  if (game) {
    gameDAO.delete(game.id)
    leavers.delete(game.id)
    matches.delete(game.id)
  }
  votes.delete(tableId)
  turnDeadlines.delete(tableId)
}

export type ActError = "game-not-found" | ActionError

export function takeAction(gameId: string, playerId: PlayerId, action: PlayerAction): Result<GameState, ActError> {
  const game = gameDAO.get(gameId)
  if (!game) return { ok: false, error: "game-not-found" }
  const result = applyAction(game, playerId, action)
  if (!result.ok) return result
  clearTimeoutStreak(game.tableId, playerId)
  logMove(game, result.value, playerId, action.type)
  const next = finishIfShowdown(result.value)
  gameDAO.save(next)
  return { ok: true, value: next }

}

export type DrawCardsError = "game-not-found" | DrawError

export function drawCards(gameId: string, playerId: PlayerId, discard: number[]): Result<GameState, DrawCardsError> {
  const game = gameDAO.get(gameId)
  if (!game) return { ok: false, error: "game-not-found" }
  const result = applyDraw(game, playerId, discard)
  if (!result.ok) return result
  clearTimeoutStreak(game.tableId, playerId)
  logMove(game, result.value, playerId, "draw", discard.length)
  const next = finishIfShowdown(result.value)
  gameDAO.save(next)
  return { ok: true, value: next }
}

/* scores the hand at showdown, and records how many chips each winner took from the pot
   (worked out from stacks before and after the payout, so Ender doesn't need to know about it) */
function finishIfShowdown(game: GameState): GameState {
  if (game.phase !== "showdown") return game
  const before = game.players.map(p => p.stack)
  scoreHands(game)
  game.winnings = Object.fromEntries(
    game.players.map((p, i) => [p.id, p.stack - before[i]!] as const).filter(([, won]) => won > 0),
  )
  saveResult(game).catch(console.error)
  return game
}

export function isBotTurn(tableId: string): boolean {
  const game = gameDAO.findByTable(tableId)
  return game?.toActIndex != null && game.players[game.toActIndex]!.botFlag === true
}

export function playBot(tableId: string): GameState | null {
  const game = gameDAO.findByTable(tableId)
  if (!game || !isBotTurn(tableId)) return null
  const bot = game.players[game.toActIndex!]!
  const discard = game.phase === "draw" ? botDiscard(game, bot.id) : []
  const bet = game.phase === "draw" ? null : botBet(game, bot.id)
  let result: Result<GameState, unknown> = bet ? applyAction(game, bot.id, bet) : applyDraw(game, bot.id, discard)
  let type = bet ? bet.type : "draw"
  if (!result.ok) {
    result = applyAction(game, bot.id, { type: "fold" })
    type = "fold"
  }
  if (!result.ok) return null
  logMove(game, result.value, bot.id, type, type === "draw" ? discard.length : null)
  const finished = finishIfShowdown(result.value)
  gameDAO.save(finished)
  return finished
}

function logMove(before: GameState, after: GameState, playerId: PlayerId, type: string, cardsDiscarded: number | null = null) {
  const match = matches.get(before.id)
  const seat = before.players.findIndex(p => p.id === playerId)
  if (!match || seat < 0) return
  const player = before.players[seat]!
  insertMatchAction({
    matchId: match.matchId,
    seatNumber: seat,
    userId: player.botFlag ? null : player.id,
    type,
    amount: after.players[seat]!.totalContributed - player.totalContributed,
    cardsDiscarded,
  }).catch(console.error)
}
