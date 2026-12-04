"use client"

import { fetchLoadout, onLoadoutChange } from "@/service/ShopService"
import { getCurrentUserId } from "@/service/UserService"
import type { Loadout } from "@shared/Cosmetics"
import { usePathname } from "next/navigation"
import { useEffect, useState } from "react"

const CACHE_TTL_MS = 30_000
let cachedUserId: string | null = null
let cachedLoadout: Loadout | null = null
let cachedAt = 0
let inFlight: Promise<Loadout> | null = null

function loadFor(userId: string): Promise<Loadout> {
  const now = Date.now()
  if (process.env.NODE_ENV !== "test" && cachedUserId === userId && cachedLoadout && now - cachedAt < CACHE_TTL_MS) {
    return Promise.resolve(cachedLoadout)
  }
  if (cachedUserId === userId && inFlight) return inFlight
  cachedUserId = userId
  inFlight = fetchLoadout()
    .then((result) => {
      cachedLoadout = result
      cachedAt = Date.now()
      return result
    })
    .finally(() => {
      inFlight = null
    })
  return inFlight
}

export function useMyLoadout(): Loadout {
  const pathname = usePathname()
  const [loadout, setLoadout] = useState<Loadout>(() => {
    if (process.env.NODE_ENV === "test") return {}
    const userId = getCurrentUserId()
    return userId && cachedUserId === userId && cachedLoadout ? cachedLoadout : {}
  })

  useEffect(() => {
    const userId = getCurrentUserId()
    if (!userId) {
      setLoadout({})
      return
    }
    let active = true
    loadFor(userId)
      .then((next) => active && setLoadout(next))
      .catch(() => active && setLoadout({}))
    return () => {
      active = false
    }
  }, [pathname])

  useEffect(
    () =>
      onLoadoutChange((next) => {
        cachedLoadout = next
        cachedAt = Date.now()
        setLoadout(next)
      }),
    [],
  )

  return loadout
}
