import { subscribeSocket } from "@/service/SocketService"
import type { EmotePlayed, EmoteReply, EmoteSlot } from "@shared/Cosmetics"

export interface EmoteConnection {
  send: (slot: EmoteSlot) => Promise<EmoteReply>
  stop: () => void
}

export function watchEmotes(tableId: string, onPlayed: (played: EmotePlayed) => void): EmoteConnection {
  const { socket, stop } = subscribeSocket([["emote:join", tableId]], {
    "emote:played": (data) => onPlayed(data as EmotePlayed),
  })
  return {
    send: (slot) => new Promise((resolve) => socket.emit("emote:send", { tableId, slot }, resolve)),
    stop,
  }
}
