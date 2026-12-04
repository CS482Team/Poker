import type { ChatMessage, ChatReply } from "@shared/Chat"
import { subscribeSocket } from "@/service/SocketService"

export interface ChatConnection {
  send: (body: string) => Promise<ChatReply>
  stop: () => void
}

export function watchChat(
  tableId: string,
  onHistory: (messages: ChatMessage[]) => void,
  onMessage: (message: ChatMessage) => void,
): ChatConnection {
  const { socket, stop } = subscribeSocket(
    [["chat:join", tableId, onHistory as (...args: unknown[]) => void]],
    { "chat:message": (data) => onMessage(data as ChatMessage) },
  )
  return {
    send: (body) => new Promise((resolve) => socket.emit("chat:send", { tableId, body }, resolve)),
    stop,
  }
}
