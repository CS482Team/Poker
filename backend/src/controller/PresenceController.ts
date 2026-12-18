import { getAllTables } from "../dao/TableDAO"
import { gameDAO } from "../dao/GameDAO"
import { droppedPlayers } from "../services/PresenceService"
import { connectedUserIds } from "../socket/io"
import { removeFromTable, tryStartGame } from "./GameController"

const SWEEP_INTERVAL = 15000

export async function sweepDisconnected() {
  for (const table of await getAllTables()) {
    const connected = await connectedUserIds(table.id)
    if (!connected) return
    const seated = table.seats.map((seat) => seat.userId)
    for (const userId of droppedPlayers(table.id, seated, connected)) {
      await removeFromTable(table.id, userId, "was removed after disconnecting")
    }
    if (seated.length > 0 && !gameDAO.findByTable(table.id)) {
      await tryStartGame(table.id)
    }
  }
}

export function startPresenceSweep(interval = SWEEP_INTERVAL) {
  const timer = setInterval(() => void sweepDisconnected().catch(console.error), interval)
  timer.unref()
  return timer
}
