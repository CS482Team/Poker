import { getSupabase } from "../config/Supabase"
import type { PlayerSummary } from "../../../shared/PlayerHistory"
import type { MyProfile } from "../../../shared/User"

const TOKEN_TTL_MS = 60_000
const ROLE_TTL_MS = 30_000
const MAX_CACHE_SIZE = 2000
const tokenCache = new Map<string, { userId: string | null; expiresAt: number }>()
const roleCache = new Map<string, { role: number; expiresAt: number }>()
const bannedUsers = new Set<string>()
let jwks: ReturnType<typeof import("jose").createRemoteJWKSet> | null = null

async function getJwks() {
  if (jwks) return jwks
  const url = process.env.SUPABASE_URL
  if (!url || !/^https?:\/\//.test(url)) return null
  const { createRemoteJWKSet } = await import("jose")
  jwks = createRemoteJWKSet(new URL(`${url.replace(/\/$/, "")}/auth/v1/.well-known/jwks.json`))
  return jwks
}

async function verifyJwtLocally(token: string): Promise<string | null | undefined> {
  if (token.split(".").length !== 3) return undefined
  const secret = process.env.SUPABASE_JWT_SECRET
  try {
    const { jwtVerify } = await import("jose")
    if (secret) {
      const { payload } = await jwtVerify(token, new TextEncoder().encode(secret))
      return typeof payload.sub === "string" ? payload.sub : null
    }
    const keySet = await getJwks()
    if (!keySet) return undefined
    const { payload } = await jwtVerify(token, keySet)
    return typeof payload.sub === "string" ? payload.sub : null
  } catch {
    return undefined
  }
}

/* gets a user's chips */
export async function getBalance(userId: string): Promise<number> {
  const { data, error } = await getSupabase().from("user").select("chip_balance").eq("id", userId).single()

  if (error) throw error

  return data.chip_balance
}

/* gets a user's display name */
export async function getUsername(userId: string): Promise<string> {
  const { data, error } = await getSupabase().from("user").select("username").eq("id", userId).single()

  if (error) throw error

  return data.username
}

/* saves a user's new chip total */
export async function setBalance(userId: string, balance: number): Promise<void> {
  const { error } = await getSupabase().from("user").update({ chip_balance: balance }).eq("id", userId)

  if (error) throw error
}

export async function getRole(userId: string): Promise<number> {
  if (process.env.NODE_ENV !== "test") {
    const cached = roleCache.get(userId)
    if (cached && cached.expiresAt > Date.now()) return cached.role
  }
  const { data, error } = await getSupabase().from("user").select("role").eq("id", userId).single()

  if (error) throw error

  if (process.env.NODE_ENV !== "test") {
    if (roleCache.size >= MAX_CACHE_SIZE) roleCache.clear()
    roleCache.set(userId, { role: data.role, expiresAt: Date.now() + ROLE_TTL_MS })
  }
  return data.role
}

export async function getUserIdFromToken(token: string): Promise<string | null> {
  if (process.env.NODE_ENV !== "test") {
    const cached = tokenCache.get(token)
    if (cached && cached.expiresAt > Date.now()) {
      return cached.userId && bannedUsers.has(cached.userId) ? null : cached.userId
    }
    const localId = await verifyJwtLocally(token)
    if (localId !== undefined) {
      const resolved = localId && bannedUsers.has(localId) ? null : localId
      if (tokenCache.size >= MAX_CACHE_SIZE) tokenCache.clear()
      tokenCache.set(token, { userId: resolved, expiresAt: Date.now() + TOKEN_TTL_MS })
      return resolved
    }
  }

  const { data } = await getSupabase().auth.getUser(token)
  const user = data.user
  const userId = !user || (user.banned_until && new Date(user.banned_until) > new Date()) ? null : user.id

  if (process.env.NODE_ENV !== "test") {
    if (tokenCache.size >= MAX_CACHE_SIZE) tokenCache.clear()
    tokenCache.set(token, { userId, expiresAt: Date.now() + TOKEN_TTL_MS })
  }

  return userId
}

export async function removeUser(userId: string): Promise<void> {
  const { error } = await getSupabase().auth.admin.updateUserById(userId, { ban_duration: "876000h" })
  if (error) throw error
  const { error: dbError } = await getSupabase().from("user").update({ banned: true }).eq("id", userId)
  if (dbError) throw dbError
  bannedUsers.add(userId)
  roleCache.delete(userId)
}

export async function getProfile(userId: string): Promise<Omit<MyProfile, "badges">> {
  const { data, error } = await getSupabase().from("user").select("id, username, avatar_url, is_guest").eq("id", userId).single()

  if (error) throw error

  return { id: userId, username: data.username, avatarUrl: data.avatar_url, email: "", isGuest: data.is_guest }
}

export async function setUsername(userId: string, username: string): Promise<boolean> {
  const { error } = await getSupabase().from("user").update({ username }).eq("id", userId)

  if (error?.code === "23505") return false
  if (error) throw error

  return true
}

export async function setAvatarUrl(userId: string, avatarUrl: string | null): Promise<void> {
  const { error } = await getSupabase().from("user").update({ avatar_url: avatarUrl }).eq("id", userId)

  if (error) throw error
}

export async function getAllPlayers(): Promise<PlayerSummary[]> {
  const { data, error } = await getSupabase()
    .from("user")
    .select("id, username, chip_balance, banned, match_players(count)")
    .eq("role", 0)
    .order("username")
    .limit(500)

  if (error) throw error

  return data.map((row: any) => ({
    id: row.id,
    username: row.username,
    balance: row.chip_balance,
    handsPlayed: row.match_players[0]?.count ?? 0,
    banned: row.banned,
  }))
}

export async function getDailyReward(userId: string): Promise<{ lastClaimAt: string | null; streak: number }> {
  const { data, error } = await getSupabase().from("user").select("last_daily_reward_at, current_streak").eq("id", userId).single()

  if (error) throw error

  return { lastClaimAt: data.last_daily_reward_at, streak: data.current_streak }
}

export async function recordDailyClaim(userId: string, previous: string | null, now: Date, day: number): Promise<boolean> {
  let query = getSupabase().from("user").update({ last_daily_reward_at: now.toISOString(), current_streak: day }).eq("id", userId)
  query = previous ? query.eq("last_daily_reward_at", previous) : query.is("last_daily_reward_at", null)
  const { data, error } = await query.select("id")

  if (error) throw error

  return data.length === 1
}

export async function unbanUser(userId: string): Promise<void> {
  const { error } = await getSupabase().auth.admin.updateUserById(userId, { ban_duration: "none" })
  if (error) throw error
  const { error: dbError } = await getSupabase().from("user").update({ banned: false }).eq("id", userId)
  if (dbError) throw dbError
  bannedUsers.delete(userId)
}

/* a leaderboard player's chips, or null if they can't be ranked (a guest, an admin, or no such user) */
export async function getRankableBalance(userId: string): Promise<number | null> {
  const { data, error } = await getSupabase().from("user").select("chip_balance, is_guest, role").eq("id", userId).maybeSingle()
  if (error) throw error
  return data && !data.is_guest && data.role === 0 ? data.chip_balance : null
}
