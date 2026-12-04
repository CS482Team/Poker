import type { Table } from "@shared/Table"
import type { PlayerView } from "@shared/PlayerView"
import { io, type Socket } from "socket.io-client"
import { socketAuth } from "@/service/AuthService"

let sharedSocket: Socket | null = null
let refCount = 0

function acquireSocket(): Socket {
  if (!sharedSocket) {
    sharedSocket = io(process.env.NEXT_PUBLIC_API_URL, { auth: socketAuth })
  }
  refCount += 1
  return sharedSocket
}

function releaseSocket(socket: Socket) {
  refCount = Math.max(0, refCount - 1)
  if (refCount === 0 && sharedSocket === socket) {
    socket.disconnect()
    sharedSocket = null
  }
}

export function subscribeSocket(
  joins: [string, unknown?, ((...args: unknown[]) => void)?][],
  handlers: Record<string, (data: unknown) => void>,
) {
  const socket = acquireSocket()
  const emitJoins = () => {
    for (const [event, payload, ack] of joins) {
      if (ack) socket.emit(event, payload, ack)
      else socket.emit(event, payload)
    }
  }
  if (socket.connected) emitJoins()
  socket.on("connect", emitJoins)
  for (const [event, handler] of Object.entries(handlers)) socket.on(event, handler)
  return {
    socket,
    stop: () => {
      socket.off?.("connect", emitJoins)
      for (const [event, handler] of Object.entries(handlers)) socket.off?.(event, handler)
      releaseSocket(socket)
    },
  }
}

export function watchTable(tableId: string, onTable: (table: Table) => void, onView: (view: PlayerView | null) => void) {
  return subscribeSocket([["watch", tableId], ["watchHand", tableId]], {
    table: (data) => onTable(data as Table),
    view: (data) => onView(data as PlayerView | null),
  }).stop
}

export function watchTables(onTables: (tables: Table[]) => void) {
  return subscribeSocket([["watchLobby", undefined]], {
    tables: (data) => onTables(data as Table[]),
  }).stop
}

export function watchBalance(onBalance: (balance: number) => void) {
  return subscribeSocket([], {
    balance: (data) => onBalance(data as number),
  }).stop
}
