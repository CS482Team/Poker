"use client"

import { supabase } from "@/app/supabaseClient"
import { usePathname, useRouter } from "next/navigation"
import { useEffect, useState } from "react"

const PUBLIC_PAGES = ["/login", "/signup", "/auth"]

export default function AuthGate({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const [ready, setReady] = useState(false)

  useEffect(() => {
    if (PUBLIC_PAGES.some((p) => pathname.startsWith(p))) {
      setReady(true)
      return
    }
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) setReady(true)
      else router.replace("/login")
    })
  }, [pathname, router])

  if (!ready) return null
  return <>{children}</>
}
