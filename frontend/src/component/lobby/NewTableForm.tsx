"use client"

import Stepper from "@/component/common/Stepper"
import { setCurrentTableId } from "@/service/CurrentTableService"
import { createTable, joinTable } from "@/service/TableService"
import { fetchUsername, getCurrentUserId, getCurrentUsername } from "@/service/UserService"
import { MAX_PLAYERS, MIN_PLAYERS } from "@shared/Rules"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"

const labelClass = "grid gap-1.5 text-sm text-[#b5a9a9]"
const inputClass = "w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-[#f5f2ef] [color-scheme:dark]"
const numberClass = `${inputClass} [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none`

function Money({ children }: { children: React.ReactNode }) {
  return (
    <span className="relative">
      {children}
      <span aria-hidden className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#b5a9a9]">$</span>
    </span>
  )
}

function isDefaultName(name: string) {
  return name === "" || name.endsWith("'s room")
}

export default function NewTableForm({ onCancel }: { onCancel: () => void }) {
  const router = useRouter()
  const [name, setName] = useState("")
  const [maxPlayers, setMaxPlayers] = useState(MAX_PLAYERS)
  const [buyIn, setBuyIn] = useState(100)
  const [minimumBet, setMinimumBet] = useState(10)
  const [ante, setAnte] = useState(5)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [botCount, setBotCount] = useState(0)

  function changeSeats(seats: number) {
    setMaxPlayers(seats)
    setBotCount(Math.min(botCount, seats - 1))
  }

  useEffect(() => {
    const room = (username: string) => `${username}'s room`
    setName((current) => current || room(getCurrentUsername() || "New"))
    const userId = getCurrentUserId()
    if (!userId) return
    fetchUsername(userId)
      .then((username) => setName((current) => (isDefaultName(current) ? room(username) : current)))
      .catch(() => {})
  }, [])

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (submitting) return
    setSubmitting(true)
    try {
      const id = await createTable({ name, maxPlayers, buyIn, minimumBet, ante, botCount })
      await joinTable(id)
      setCurrentTableId(id)
      onCancel()
      router.push(`/table/${id}`)
    } catch (err) {
      setError((err as Error).message)
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4">
      <form onSubmit={submit} className="w-full max-w-[460px] rounded-lg border border-black/70 bg-[#181414] text-[#f5f2ef] shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <h2 className="text-xl font-bold">New Table</h2>
          <button type="button" onClick={onCancel} aria-label="Close" className="text-2xl text-[#b5a9a9]">
            ×
          </button>
        </div>
        <div className="grid grid-cols-2 gap-3 p-4">
          <label className={`${labelClass} col-span-2`}>
            Table Name
            <input required value={name} onChange={(e) => setName(e.target.value)} className={inputClass} />
          </label>
          <Stepper label="Seats" value={maxPlayers} min={MIN_PLAYERS} max={MAX_PLAYERS} onChange={changeSeats} />
          <Stepper label="Bots" value={botCount} min={0} max={maxPlayers - 1} onChange={setBotCount} />
          <div className="col-span-2 grid grid-cols-3 gap-2.5">
            <label className={labelClass}>
              Buy In
              <Money>
                <input type="number" min={1} required value={buyIn} onChange={(e) => setBuyIn(Number(e.target.value))} className={`${numberClass} pl-7`} />
              </Money>
            </label>
            <label className={labelClass}>
              Ante
              <Money>
                <input type="number" min={0} required value={ante} onChange={(e) => setAnte(Number(e.target.value))} className={`${numberClass} pl-7`} />
              </Money>
            </label>
            <label className={labelClass}>
              Min Bet
              <Money>
                <input type="number" min={0} required value={minimumBet} onChange={(e) => setMinimumBet(Number(e.target.value))} className={`${numberClass} pl-7`} />
              </Money>
            </label>
          </div>
          {error && <p className="col-span-2 text-sm text-red-400">{error}</p>}
          <div className="col-span-2 mt-1 flex justify-end">
            <button type="submit" disabled={submitting} className="primary-action">
              {submitting ? "Creating…" : "Create"}
            </button>
          </div>
        </div>
      </form>
    </div>
  )
}
