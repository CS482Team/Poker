import { Request, Response } from "express"
import type { NewTable, Table, TableSettings } from "../../../shared/Table"
import { MAX_PLAYERS, MIN_PLAYERS } from "../../../shared/Rules"
import { getActiveEvent } from "../dao/EventDAO"
import { createTable, getAllTables, getTable, updateTableSettings } from "../dao/TableDAO"
import { addPlayer } from "../dao/TablePlayersDAO"
import { getBalance, getProfile } from "../dao/UserDAO"
import { announce, changeBalance } from "../services/SeatService"
import { broadcastChange } from "../socket/io"
import { playBotLater, removeFromTable, tryStartGame } from "./GameController"
import { withCosmetics } from "../services/ShopService"
import { withBadges } from "../services/BadgeService"

/* handles GET /tables */
export async function listTables(_req: Request, res: Response) {
  const tables = await getAllTables()
  res.json(tables)
}

/* handles GET /tables/:id */
export async function getTableById(req: Request<{ id: string }>, res: Response) {
  const table = await getTable(req.params.id)
  if (!table) {
    res.status(404).json({ error: "Table not found" })
    return
  }
  res.json(await withBadges(await withCosmetics(table)))
}

/* handles POST /tables and tells the lobby */
export async function addTable(req: Request<{}, {}, NewTable>, res: Response) {
  if ((await getProfile(res.locals.userId)).isGuest) {
    res.status(403).json({ error: "Guests can't create tables" })
    return
  }
  if (!isValidNewTable(req.body)) {
    res.status(400).json({ error: "Invalid table" })
    return
  }
  const existing = (await getAllTables()).find(t => t.hostId === res.locals.userId)
  if (existing) {
    res.status(409).json({ error: "You already have a table", tableId: existing.id })
    return
  }
  const id = await createTable({ ...req.body, hostId: res.locals.userId, name: req.body.name.trim() })
  await broadcastChange(id)
  res.status(201).json({ id })
}

/* handles leaving, deletes an empty table and tells watchers */
export async function leaveTable(req: Request<{ id: string }>, res: Response) {
  await removeFromTable(req.params.id, res.locals.userId)
  res.status(204).end()
}

/* handles joining, seats the user and tells watchers */
export async function joinTable(req: Request<{ id: string }>, res: Response) {
  const userId = res.locals.userId
  const table = await getTable(req.params.id)
  if (!table) {
    res.status(404).json({ error: "Table not found" })
    return
  }
  if (table.seats.some((seat) => seat.userId === userId)) { /* Already seated */
    res.status(204).end()
    return
  }
  const seatNumber = firstFreeSeat(table)
  if (seatNumber === -1) {
    res.status(409).json({ error: "Table full" })
    return
  }
  if ((await getBalance(userId)) < table.buyIn) {
    res.status(409).json({ error: "Insufficient balance" })
    return
  }
  const event = await getActiveEvent()
  const bonus = Math.round(table.buyIn * (event?.multiplier ?? 1)) - table.buyIn
  await addPlayer(table.id, userId, seatNumber, table.buyIn + bonus, bonus)
  await changeBalance(userId, -table.buyIn, "buy_in")
  await announce(table.id, userId, "joined the table")
  await broadcastChange(table.id)
  await dealIfReady(table.id)
  res.status(204).end()
}

export async function updateSettings(req: Request<{ id: string }, {}, TableSettings>, res: Response) {
  const table = await getTable(req.params.id)
  if (!table) {
    res.status(404).json({ error: "Table not found" })
    return
  }
  if (res.locals.userId !== table.hostId) {
    res.status(403).json({ error: "Only the host can change settings" })
    return
  }
  if (!isValidSettings(req.body, table.maxPlayers)) {
    res.status(400).json({ error: "Invalid settings" })
    return
  }
  const { name, botCount, chatEnabled, turnTimerEnabled } = req.body
  await updateTableSettings(table.id, { name: name.trim(), botCount, chatEnabled, turnTimerEnabled })
  await broadcastChange(table.id)
  await dealIfReady(table.id)
  res.status(204).end()
}

/* HELPER FUNCTIONS */

async function dealIfReady(tableId: string) {
  await tryStartGame(tableId)
  playBotLater(tableId)
}

/* finds the lowest empty seat */
function firstFreeSeat(table: Table) {
  if (table.seats.length + table.botCount >= table.maxPlayers) return -1
  const taken = new Set(table.seats.map((seat) => seat.seatNumber))
  for (let seatNumber = 0; seatNumber < table.maxPlayers; seatNumber++) {
    if (!taken.has(seatNumber)) return seatNumber
  }
  return -1
}

/* checks the new table settings */
function isValidNewTable(body: NewTable) {
  return (
    typeof body.name === "string" &&
    body.name.trim() !== "" &&
    Number.isInteger(body.maxPlayers) &&
    body.maxPlayers >= MIN_PLAYERS &&
    body.maxPlayers <= MAX_PLAYERS &&
    Number.isInteger(body.buyIn) &&
    body.buyIn > 0 &&
    Number.isInteger(body.minimumBet) &&
    body.minimumBet >= 0 &&
    Number.isInteger(body.ante) &&
    body.ante >= 0 &&
    (body.botCount === undefined || (Number.isInteger(body.botCount) && body.botCount >= 0 && body.botCount < body.maxPlayers))
    // bots must leave at least one seat for a person (the database checks bot_count < max_players too)

  )
}

/* checks the new room settings */
function isValidSettings(body: TableSettings, maxPlayers: number) {
  return (
    typeof body.name === "string" &&
    body.name.trim() !== "" &&
    Number.isInteger(body.botCount) &&
    body.botCount >= 0 &&
    body.botCount < maxPlayers &&
    typeof body.chatEnabled === "boolean" &&
    typeof body.turnTimerEnabled === "boolean"
  )
}