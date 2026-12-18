import type { GameState } from "../../../shared/GameState"
import { logBalanceChange } from "../dao/BalanceLogDAO"
import { deleteTable, getTable } from "../dao/TableDAO"
import { countPlayers, removePlayer } from "../dao/TablePlayersDAO"
import { getBalance, getUsername, setBalance } from "../dao/UserDAO"
import { sendSystemMessage } from "./ChatService"
import { endGame, leaveGame } from "./GameService"
import { forgetPresence } from "./PresenceService"
import { broadcastChange, broadcastChat, emitBalance } from "../socket/io"

export async function changeBalance(userId: string, delta: number, reason: string) {
  const next = (await getBalance(userId)) + delta
  await setBalance(userId, next)
  await logBalanceChange(userId, delta, reason)
  emitBalance(userId, next)
}

export async function announce(tableId: string, userId: string, event: string) {
  try {
    broadcastChat(await sendSystemMessage(tableId, `${await getUsername(userId)} ${event}`))
  } catch (err) {
    console.error("chat announcement failed", err)
  }
}

export async function cashOutAndRemove(tableId: string, userId: string, reason = "left the table"): Promise<GameState | null> {
  const game = leaveGame(tableId, userId)
  const seat = await removePlayer(tableId, userId)
  const gameStack = game?.players.find((p) => p.id === userId)?.stack
  if (seat) await changeBalance(userId, Math.max(0, (gameStack ?? seat.stack) - seat.bonus), "cash_out")
  forgetPresence(tableId, userId)
  if ((await countPlayers(tableId)) === 0) {
    endGame(tableId)
    const remaining = await getTable(tableId)
    if (!remaining || remaining.botCount === 0) await deleteTable(tableId)
  } else if (seat) {
    await announce(tableId, userId, reason)
  }
  await broadcastChange(tableId)
  return game
}
