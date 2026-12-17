import { authHeaders } from "@/service/AuthService"

const BALANCE_TTL_MS = 10_000
let cachedBalance: number | null = null
let cachedAt = 0
let inFlight: Promise<number> | null = null

export async function fetchBalance(force = false): Promise<number> {
  const now = Date.now()
  if (!force && process.env.NODE_ENV !== "test" && cachedBalance !== null && now - cachedAt < BALANCE_TTL_MS) {
    return cachedBalance
  }
  if (!force && process.env.NODE_ENV !== "test" && inFlight) return inFlight
  inFlight = fetch(`${process.env.NEXT_PUBLIC_API_URL}/users/me/balance`, { headers: await authHeaders() })
    .then(async (res) => {
      if (!res.ok) throw new Error("Could not load balance")
      const body = (await res.json()) as { balance: number }
      cachedBalance = body.balance
      cachedAt = Date.now()
      return body.balance
    })
    .finally(() => {
      inFlight = null
    })
  return inFlight
}

const BALANCE_EVENT = "balance-changed"

export function announceBalance(balance: number): void {
  cachedBalance = balance
  cachedAt = Date.now()
  window.dispatchEvent(new CustomEvent<number>(BALANCE_EVENT, { detail: balance }))
}

export function onBalanceChange(listener: (balance: number) => void): () => void {
  const handle = (event: Event) => listener((event as CustomEvent<number>).detail)
  window.addEventListener(BALANCE_EVENT, handle)
  return () => window.removeEventListener(BALANCE_EVENT, handle)
}
