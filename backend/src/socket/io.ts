import type { Server as HttpServer } from "http"
import { Server } from "socket.io"
import type { ChatMessage } from "../../../shared/Chat"
import type { EmotePlayed } from "../../../shared/Cosmetics"
import { getAllTables, getTable } from "../dao/TableDAO"
import { getUserIdFromToken } from "../dao/UserDAO"
import { getTableView } from "../services/GameService"
import { chatRoom, registerChat } from "./chat"
import { emoteRoom, registerEmotes } from "./emote"
import { withCosmetics } from "../services/ShopService"
import { withBadges } from "../services/BadgeService"

const LOBBY = "lobby"
let io: Server | undefined

export function initSocket(server: HttpServer) {
  io = new Server(server, {
    cors: { origin: process.env.FRONTEND_URL },
    perMessageDeflate: { threshold: 1024 },
  })

  io.use(async (socket, next) => {
    const token = socket.handshake.auth?.token
    socket.data.userId = typeof token === "string" ? await getUserIdFromToken(token) : null
    next()
  })

  io.on("connection", (socket) => {
    if (typeof socket.data.userId === "string") void socket.join(userRoom(socket.data.userId))
    socket.on("watch", async (tableId: string, ack?: () => void) => {
      await socket.join(tableId)
      ack?.()
    })
    socket.on("watchHand", async (tableId: string, ack?: () => void) => {
      await socket.join(handRoom(tableId))
      const view = getTableView(tableId, socket.data.userId)
      if (view) socket.emit("view", view)
      ack?.()
    })
    socket.on("watchLobby", async (ack?: () => void) => {
      await socket.join(LOBBY)
      ack?.()
    })
    registerChat(socket, broadcastChat) // passed in so chat.ts doesn't import io.ts (avoids a circular import)
    registerEmotes(socket, broadcastEmote) // same reason
  })
}

/* BROADCASTS */

/* sends the latest table and lobby state to watchers */
export async function broadcastChange(tableId: string) {
  if (!io) return
  const table = await getTable(tableId)
  if (table) io.to(tableId).emit("table", await withBadges(await withCosmetics(table)))
  io.to(LOBBY).emit("tables", await getAllTables())
}

export async function connectedUserIds(tableId: string): Promise<Set<string> | null> {
  if (!io) return null
  const sockets = await io.in(tableId).fetchSockets()
  const ids = sockets.map((socket) => socket.data.userId).filter((id): id is string => typeof id === "string")
  return new Set(ids)
}

/* sends the latest game state to watchers */
export async function sendViews(tableId: string) {
  if (!io) return
  const sockets = await io.in(handRoom(tableId)).fetchSockets()
  for (const socket of sockets) {
    socket.emit("view", getTableView(tableId, socket.data.userId))
  }
}

/* sends a new chat message to everyone in that table's chat */
export function broadcastChat(message: ChatMessage) {
  io?.to(chatRoom(message.tableId)).emit("chat:message", message)
}

/* sends a played emote to everyone watching that table */
export function broadcastEmote(played: EmotePlayed) {
  io?.to(emoteRoom(played.tableId)).emit("emote:played", played)
}

export function emitBalance(userId: string, balance: number) {
  io?.to(userRoom(userId)).emit("balance", balance)
}

function userRoom(userId: string) {
  return `user:${userId}`
}

/* HELPERS */

function handRoom(tableId: string) {
  return `hand:${tableId}`
}