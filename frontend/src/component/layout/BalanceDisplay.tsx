"use client"

import { announceBalance, fetchBalance, onBalanceChange } from "@/service/BalanceService"
import { watchBalance } from "@/service/SocketService"
import { usePathname } from "next/navigation"
import { useEffect, useState } from "react"

export default function BalanceDisplay() {
  const pathname = usePathname()
  const [balance, setBalance] = useState<number | null>(null)

  useEffect(() => {
    fetchBalance().then(setBalance).catch(console.error)
  }, [pathname])

  useEffect(() => onBalanceChange(setBalance), [])
  useEffect(() => watchBalance(announceBalance), [])

  return (
    <span className="balance-pill flex items-center gap-2 rounded-full border border-white/10 bg-black/40 py-1.5 pl-2 pr-4 text-base font-semibold text-white">
      <span className="chip" aria-hidden />
      {balance === null ? "…" : `$${balance.toLocaleString()}`}
    </span>
  )
}
