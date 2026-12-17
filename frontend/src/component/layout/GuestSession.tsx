"use client"

import { supabase } from "@/app/supabaseClient"
import { usePathname } from "next/navigation"
import { useEffect } from "react"

const AUTH_PAGES = ["/login", "/signup", "/auth"]

export default function GuestSession() {
  const pathname = usePathname()

  useEffect(() => {
    if (AUTH_PAGES.some((page) => pathname.startsWith(page))) return
    let stopped = false
    supabase.auth.getSession().then(({ data }) => {
      if (stopped || data.session) return
      supabase.auth
        .signInAnonymously()
        .then(({ error }) => {
          if (!error && !stopped) location.reload()
        })
        .catch(console.error)
    })
    return () => {
      stopped = true
    }
  }, [pathname])

  return null
}
