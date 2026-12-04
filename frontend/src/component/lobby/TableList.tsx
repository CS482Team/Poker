"use client"

import type { Table } from "@shared/Table"
import DailyRewards from "@/component/lobby/DailyRewards"
import Icon, { JOIN, LOCK, PLUS, RETURN } from "@/component/common/Icon"
import NewTableForm from "@/component/lobby/NewTableForm"
import { getCurrentTableId, setCurrentTableId } from "@/service/CurrentTableService"
import { watchTables } from "@/service/SocketService"
import { fetchTables, joinTable, SIGNED_OUT } from "@/service/TableService"
import { isGuest } from "@/service/UserService"
import { useIsMobile } from "@/hook/useIsMobile"
import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"

function isTableFull(table: Table) {
  return table.seats.length + table.botCount >= table.maxPlayers
}

function actionLabel(isCurrent: boolean, isFull: boolean) {
  if (isCurrent) return "Return"
  return isFull ? "Full" : "Join"
}

function actionIcon(isCurrent: boolean, isFull: boolean) {
  if (isCurrent) return RETURN
  return isFull ? LOCK : JOIN
}

export default function TableList() {
  const router = useRouter()
  const isMobile = useIsMobile()
  const [tables, setTables] = useState<Table[]>([])
  const [loading, setLoading] = useState(true)
  const [guest, setGuest] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [creating, setCreating] = useState(false)
  const [currentId, setCurrentId] = useState<string | null>(null)

  useEffect(() => setGuest(isGuest()), [])

  useEffect(() => {
    setCurrentId(getCurrentTableId())
    fetchTables()
      .then((loaded) => {
        setTables(loaded)
        setError(null)
      })
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false))
    return watchTables(setTables)
  }, [])

  async function enter(table: Table, isCurrent: boolean) {
    try {
      if (!isCurrent) {
        await joinTable(table.id)
        setCurrentTableId(table.id)
      }
      router.push(`/table/${table.id}`)
    } catch (err) {
      if ((err as Error).message === SIGNED_OUT) router.push("/login")
      else setError((err as Error).message)
    }
  }

  return (
    <div className="page-shell">
      <div className="page-header tables-header">
        <div className="flex items-center gap-3">
          {!guest && (
            <button type="button" aria-label="New Table" title="New Table" onClick={() => setCreating(true)} className="primary-action icon-action">
              <Icon d={PLUS} size={20} weight={2.5} />
            </button>
          )}
          <h1 className="page-title">
            Tables {!isMobile && <small>{tables.length} tables</small>}
          </h1>
        </div>
        <DailyRewards />
      </div>

      {creating && <NewTableForm onCancel={() => setCreating(false)} />}

      {error && <p role="alert" className="mb-4 text-center text-base font-medium text-white [text-shadow:0_1px_3px_rgb(0_0_0/0.7)]">{error}</p>}

      <div className="panel overflow-hidden">
        <div className="hidden grid-cols-[1.5fr_.7fr_.6fr_.8fr_220px] gap-4 border-b border-black/60 bg-gradient-to-b from-[#3a3535] to-[#211d1d] px-[22px] py-[15px] text-sm leading-[19px] text-[#b5a9a9] md:grid">
          <span>Table</span>
          <span>Seats</span>
          <span>Buy In</span>
          <span>Ante / Min Bet</span>
          <span className="text-right">Actions</span>
        </div>

        {tables.map((table) => {
          const full = isTableFull(table)
          const current = table.id === currentId
          const stakes = `$${table.ante} / $${table.minimumBet}`
          const seats = `${table.seats.length + table.botCount}/${table.maxPlayers}`
          return (
            <div key={table.id} className="list-row grid gap-3 border-b border-white/10 px-[22px] py-3.5 last:border-0 md:grid-cols-[1.5fr_.7fr_.6fr_.8fr_220px] md:items-center md:gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className={`size-2 rounded-full ${full ? "bg-[#6b6262]" : "bg-[#6fd099]"}`}/>
                  <strong className="text-base">{table.name}</strong>
                </div>
                <span className="mt-1 block text-sm text-[#b5a9a9] md:hidden"> {seats} players · ${table.buyIn} · {stakes}</span>
              </div>
              <span className="hidden text-sm text-[#b5a9a9] md:block">{seats} players</span>
              <span className="hidden text-sm md:block">${table.buyIn}</span>
              <span className="hidden text-sm md:block">{stakes}</span>
              <div className="flex flex-wrap items-center gap-2 md:flex-row-reverse md:justify-start">
                <button type="button" disabled={full && !current} onClick={() => enter(table, current)} className="secondary-action small min-w-24 gap-1.5 disabled:cursor-not-allowed disabled:opacity-40">
                  <Icon d={actionIcon(current, full)} size={14} />
                  {actionLabel(current, full)}
                </button>
              </div>
            </div>
          )
        })}

        {loading && (
          <div className="px-6 py-14 text-center">
            <p className="text-sm text-[#a99898]">Loading tables…</p>
          </div>
        )}

        {!loading && !error && tables.length === 0 && (
          <div className="px-6 py-14 text-center">
            <p className="text-sm text-[#a99898]">No tables yet.</p>
          </div>
        )}
      </div>
    </div>
  )
}
