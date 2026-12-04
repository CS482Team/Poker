"use client"

import ActionBar from "@/component/table/ActionBar"
import CardFan from "@/component/table/CardFan"
import Avatar from "@/component/cosmetic/Avatar"
import { AvatarBadge } from "@/component/badge/BadgeIcon"
import { NameTagTitle } from "@/component/cosmetic/NameTag"
import ChatPanel from "@/component/table/ChatPanel"
import Dots from "@/component/table/Dots"
import ErrorState from "@/component/common/ErrorState"
import EmoteWheel from "@/component/table/EmoteWheel"
import EmptySeat from "@/component/table/EmptySeat"
import Icon, { CROWN, LEAVE } from "@/component/common/Icon"
import RulesMenu from "@/component/table/RulesMenu"
import dynamic from "next/dynamic"
import { clearCurrentTableId } from "@/service/CurrentTableService"
import { act, draw, playAgain } from "@/service/GameService"
import { watchEmotes, type EmoteConnection } from "@/service/EmoteService"
import { playEffect } from "@/service/SoundService"
import { watchTable } from "@/service/SocketService"
import { fetchTable, leaveTable } from "@/service/TableService"
import { getCurrentUserId } from "@/service/UserService"
import { soundsForViewChange } from "@/util/Sound"
import PlayerHand from "@/component/table/PlayerHand"
import { useIsMobile } from "@/hook/useIsMobile"

const RoomSettings = dynamic(() => import("@/component/table/RoomSettings"), { ssr: false })
const LeaveConfirmModal = dynamic(() => import("@/component/table/LeaveConfirmModal"), { ssr: false })
import { useMyLoadout } from "@/hook/useMyLoadout"
import { buildSeats, findLivePlayer, getLeaveLossSummary } from "@/util/TableSeats"
import type { EmotePlayed, ShopItem } from "@shared/Cosmetics"
import type { ActionType } from "@shared/Actions"
import type { PlayerView, PublicPlayer } from "@shared/PlayerView"
import type { Seat, Table } from "@shared/Table"
import { useRouter } from "next/navigation"
import { useEffect, useRef, useState } from "react"

// how long an emote stays up over a player's seat
const EMOTE_SHOW_MS = 3000

/* [left %, top %] of each seat around the table, for a table of 1 to 6 seats */
const SEAT_SPOTS = [
  [],
  [[50, 12]],
  [[17, 24], [83, 24]],
  [[17, 24], [50, 12], [83, 24]],
  [[17, 24], [38, 12], [62, 12], [83, 24]],
  [[4, 67], [18, 26], [50, 12], [82, 26], [96, 67]],
  [[4, 67], [18, 26], [40, 12], [60, 12], [82, 26], [96, 67]],
]

const ROUND_SEAT_SPOTS = [
  [],
  [[50, 4]],
  [[15, 20], [85, 20]],
  [[7, 34], [50, 4], [93, 34]],
  [[6, 38], [30, 8], [70, 8], [94, 38]],
  [[10, 60], [14, 25], [50, 4], [86, 25], [90, 60]],
  [[10, 60], [13, 27], [38, 6], [62, 6], [87, 27], [90, 60]],
]

/* where seat `i` of a `count`-seat table sits */
function seatPosition(i: number, count: number, round: boolean) {
  const [left, top] = (round ? ROUND_SEAT_SPOTS : SEAT_SPOTS)[count]![i]!
  return { left: `${left}%`, top: `${top}%` }
}

export default function GameTable({ id }: { id: string }) {
  const router = useRouter()
  const isMobile = useIsMobile()
  const [table, setTable] = useState<Table | null>(null)
  const [view, setView] = useState<PlayerView | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [clockOffset, setClockOffset] = useState(0)
  const emoteTimers = useRef<Set<ReturnType<typeof setTimeout>>>(new Set())
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [confirmLeaveOpen, setConfirmLeaveOpen] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const [selected, setSelected] = useState<number[]>([])
  const canDraw = view?.phase === "draw" && view.toActSeat === view.you.seat
  const spectating = view?.you.seat === -1
  const tableSeats = table?.seats ?? []
  const seats = buildSeats(table, view)
  const leaveSummary = getLeaveLossSummary(table, view, getCurrentUserId())
  const myLoadout = useMyLoadout()
  const wheel = [myLoadout.emote_1, myLoadout.emote_2, myLoadout.emote_3, myLoadout.emote_4]
  const seated = tableSeats.some((s) => s.userId === getCurrentUserId())
  const [bubbles, setBubbles] = useState<Record<string, { emote: ShopItem; key: number }>>({})
  const emotes = useRef<EmoteConnection | null>(null)
  const lastView = useRef<PlayerView | null>(null)

  useEffect(() => {
    fetchTable(id)
      .then((loaded) => {
        setTable(loaded)
        setError(null)
      })
      .catch((err: Error) => {
        clearCurrentTableId()
        setError(err.message)
      })
    return watchTable(id, setTable, (nextView) => {
      setClockOffset(nextView?.serverTime != null ? nextView.serverTime - Date.now() : 0)
      setView(nextView)
    })
  }, [id])

  function showEmote({ userId, emote }: EmotePlayed) {
    playEffect("emote")
    const key = Date.now() + Math.random()
    setBubbles((current) => ({ ...current, [userId]: { emote, key } }))
    const timer = setTimeout(() => {
      emoteTimers.current.delete(timer)
      setBubbles((current) => {
        if (current[userId]?.key !== key) return current
        const rest = { ...current }
        delete rest[userId]
        return rest
      })
    }, EMOTE_SHOW_MS)
    emoteTimers.current.add(timer)
  }

  useEffect(() => {
    const connection = watchEmotes(id, showEmote)
    emotes.current = connection
    return () => {
      connection.stop()
      for (const timer of emoteTimers.current) clearTimeout(timer)
      emoteTimers.current.clear()
    }
  }, [id])

  // the sounds for whatever just changed: a deal, someone's action, your turn, a win
  useEffect(() => {
    soundsForViewChange(lastView.current, view).forEach((sound) => playEffect(sound))
    lastView.current = view
  }, [view])

  useEffect(() => {
    if (!canDraw) setSelected([])
  }, [canDraw])

  async function confirmLeave() {
    setLeaving(true)
    try {
      await leaveTable(id)
      clearCurrentTableId()
      router.push("/")
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLeaving(false)
      setConfirmLeaveOpen(false)
    }
  }

  function handleLeaveClick() {
    if (leaveSummary.inActiveRound) setConfirmLeaveOpen(true)
    else confirmLeave()
  }

  async function handleAction(type: ActionType, amount?: number) {
    if (!view) return
    setBusy(true)
    setActionError(null)
    try {
      await act(view.gameId, type, amount)
    } catch (err) {
      setActionError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  function toggleCard(i: number) {
    if (selected.includes(i)) setSelected(selected.filter((x) => x !== i))
    else setSelected([...selected, i])
  }

  async function handleDraw() {
    if (!view) return
    setBusy(true)
    setActionError(null)
    try {
      await draw(view.gameId, selected)
      setSelected([])
    } catch (err) {
      setActionError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  const emoteWheel = <EmoteWheel wheel={wheel} onSend={(slot) => emotes.current?.send(slot) ?? Promise.resolve({ ok: false, error: "Not connected yet" })} />

  if (error) return <ErrorState title="Table Unavailable" message={`${error}. It may have closed.`} />
  if (!table) return <p className="page-shell text-lg text-[#d8cfcf]">Loading table…</p>

  return (
    <div className={`mx-auto grid w-full max-w-[1280px] grid-cols-[minmax(0,1fr)] gap-6 px-4 py-8 sm:px-6 md:gap-x-12 md:gap-y-12 xl:gap-x-14 ${table.chatEnabled ? "md:grid-cols-[260px_minmax(0,1fr)] lg:grid-cols-[320px_minmax(0,1fr)] xl:grid-cols-[360px_minmax(0,1fr)]" : ""}`}>
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-8 gap-y-3 md:col-span-full">
      <div className={`flex min-w-0 items-center gap-3 ${isMobile ? "w-full" : ""}`}>
        <button
          type="button"
          onClick={handleLeaveClick}
          aria-label={isMobile ? "Leave table" : undefined}
          className={`secondary-action small shrink-0 gap-1.5 ${isMobile ? "icon-action" : ""}`}
        >
          <Icon d={LEAVE} size={isMobile ? 22 : 14} />
          {!isMobile && "Leave"}
        </button>
        <h1 className="min-w-0 truncate text-xl font-bold md:text-3xl">{table.name}</h1>
        {table.hostId === getCurrentUserId() && (
          <button type="button" onClick={() => setSettingsOpen(true)} aria-label="Table settings" className="text-xl leading-none text-white/70 hover:text-white">
            ⋮
          </button>
        )}
        <span className={isMobile ? "ml-auto" : ""}>
          <RulesMenu />
        </span>
      </div>
      <div className="table-stakes flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-[#d8cfcf] md:gap-x-6">
        <span>{isMobile ? "Bet" : "Min Bet"} <b className="ml-1 text-base text-white">${table.minimumBet}</b></span>
        <span>Ante <b className="ml-1 text-base text-white">${table.ante}</b></span>
        <span>{isMobile ? "Buy" : "Buy-in"} <b className="ml-1 text-base text-white">${table.buyIn}</b></span>
        <span>{isMobile ? "Seats" : "Max Players"} <b className="ml-1 text-base text-white">{table.maxPlayers}</b></span>
        {seated && isMobile && <span className="ml-auto">{emoteWheel}</span>}
      </div>
      </div>
      {table.chatEnabled && (
        <div className="order-last h-[15rem] min-w-0 md:order-none md:h-[520px]">
          <ChatPanel tableId={table.id} userId={getCurrentUserId()} seated={seated} />
        </div>
      )}
      <div className="relative isolate mx-auto mt-10 mb-6 w-full min-w-0 max-w-[780px] px-3 sm:my-0 sm:px-0 md:mt-10">
        <div className={`poker-table relative ${isMobile ? "aspect-square rounded-full" : "h-[436px] rounded-[44%/50%]"}`}>
          {/* once the hand is paid out, the pot glides to the winner (each share to its winner in a split pot);
              the words stay for screen readers */}
          {view && Object.keys(view.winnings ?? {}).length > 0 ? (
            <>
              <p className="sr-only" role="status">{winnerText(view)}</p>
              {Object.entries(view.winnings).map(([winnerId, chips]) => {
                const seat = seats.find((s) => s.userId === winnerId)
                if (!seat) return null
                const to = seatPosition(seat.seatNumber, table.maxPlayers, isMobile)
                return (
                  <div
                    key={winnerId}
                    data-pot-slide
                    aria-hidden
                    className="pot pot-slide"
                    style={{ "--to-left": to.left, "--to-top": to.top } as React.CSSProperties}
                  >
                    <span className="chip" />
                    <strong>${chips.toLocaleString()}</strong>
                  </div>
                )
              })}
            </>
          ) : (
            view && (
              <div className="pot">
                <span className="chip" aria-hidden />
                <small>Pot</small>
                <strong>${view.pot.toLocaleString()}</strong>
              </div>
            )
          )}
          {view && (
            <p className={`absolute bottom-[72px] left-1/2 -translate-x-1/2 whitespace-nowrap text-base ${actionError ? "text-red-300" : "text-white/75"}`}>
              <span>{actionError ?? statusText(view)}</span>
              {!actionError && view.turnEndsAt && <Countdown target={view.turnEndsAt} offset={clockOffset} className="ml-2 tabular-nums text-white/50" />}
              {!actionError && view.toActSeat !== view.you.seat && <Dots />}
            </p>
          )}
          {/* every seat has a fixed spot by seat number, so players don't move as others join or leave */}
          {Array.from({ length: table.maxPlayers }, (_, seatNumber) => {
            const seat = seats.find((s) => s.seatNumber === seatNumber)
            const position = seatPosition(seatNumber, table.maxPlayers, isMobile)
            if (!seat) {
              return (
                <div key={`open-${seatNumber}`} className="absolute -translate-x-1/2 -translate-y-1/2" style={position}>
                  <EmptySeat />
                </div>
              )
            }
            const mine = seat.userId === getCurrentUserId()
            const name = mine ? "Me" : seat.username
            // the game's view of this player; `live.seat` is their place in the game's turn order, not the table seat
            const live = findLivePlayer(view, tableSeats, seat.userId)
            const won = view?.winners.includes(seat.userId)
            const bot = live ? (live.isBot ?? live.id.startsWith("bot-")) : Boolean(seat.isBot)
            const folded = live?.status === "folded"
            const watching = view !== null && !live
            const toAct = live !== undefined && live.seat === view?.toActSeat
            const dealer = live !== undefined && live.seat === view?.dealerSeat
            const fanned = live && live.cardCount > 0 && (!folded || live.cards) && (!isMobile || Boolean(live.cards))
            // winning (gold) and bot (blue) rings beat a border's colour; the turn ring is drawn
            // separately ("on-turn") so a glowing border never looks like a turn indicator
            const border = bot ? undefined : seat.cosmetics?.avatar_border
            const portraitStyle = (
              bot && !won ? { borderColor: "#72bbea" } : border && !won ? { borderColor: border.style.color, "--ring": border.style.color } : undefined
            ) as React.CSSProperties | undefined
            const ringAnimation = border?.style.animation ? `animate-${border.style.animation}` : ""
            return (
              <div
                key={seat.userId}
                data-seat
                className={`absolute -translate-x-1/2 -translate-y-1/2 text-center transition-opacity ${folded || watching ? "opacity-50" : ""}`}
                style={position}
              >
                {/* the fan sits above the portrait, which covers just the bottom of the cards (like the mockup) */}
                <div className="relative">
                  {fanned && (
                    <div
                      role="img"
                      aria-label={mine ? `You have ${live.cardCount} cards` : `${name} has ${live.cardCount} cards`}
                      className="absolute bottom-[calc(100%-18px)] left-1/2 -translate-x-1/2"
                    >
                      <CardFan count={live.cardCount} cards={live.cards} back={seat.cosmetics?.card_back} />
                    </div>
                  )}
                  {bubbles[seat.userId] && (
                    <div key={bubbles[seat.userId]!.key} role="img" aria-label={`${name} played ${bubbles[seat.userId]!.emote.name}`} className="emote-bubble">
                      {bubbles[seat.userId]!.emote.style.text}
                    </div>
                  )}
                  {won && (
                    <span role="img" aria-label="Winner" className="absolute -top-3.5 left-1/2 z-10 -translate-x-1/2 text-[#e8b84a]">
                      <Icon d={CROWN} size={18} />
                    </span>
                  )}
                  <div
                    className={`seat-portrait ${won ? "winner" : ""} ${toAct ? "on-turn" : ""} ${bot ? "bot" : ""} ${ringAnimation}`}
                    style={portraitStyle}
                  >
                    {bot ? <span className="bot-label">BOT</span> : <Avatar username={name} url={seat.cosmetics?.avatar?.assetUrl ?? seat.avatarUrl} />}
                    {!bot && <AvatarBadge badge={seat.badge} size={26} />}
                    {dealer && (
                      <span className="dealer-chip" aria-label="Dealer">
                        D
                      </span>
                    )}
                  </div>
                </div>
                <div className="seat-label">
                  <span>{name}</span>
                  <small>${(live?.stack ?? seat.stack).toLocaleString()}</small>
                </div>
                {!bot && seat.cosmetics?.name_tag && <NameTagTitle tag={seat.cosmetics.name_tag} className="seat-tag" />}
                {watching && <small>Spectating</small>}
                {live && actionText(live) && <small>{actionText(live)}</small>}
              </div>
            )
          })}
        </div>
        {(seated || (view && !spectating)) && (
          <div className="relative z-10 -mt-12 min-h-14">
            {view && !spectating && (
              <PlayerHand
                cards={view.you.hand}
                selected={selected}
                canSelect={canDraw && !busy}
                onToggle={toggleCard}
              />
            )}
            {seated && !isMobile && <div className="absolute bottom-2 right-0 z-20">{emoteWheel}</div>}
          </div>
        )}
        {canDraw && view && (
          <div className="mt-6 flex min-h-[3.25rem] items-center justify-center gap-4">
            <p aria-live="polite" className="text-sm text-[#d8cfcf]">
              {discardText(selected.length, view.you.hand.length)}
            </p>
            <button type="button" onClick={handleDraw} disabled={busy} className="secondary-action">
              Draw
            </button>
          </div>
        )}
        {view?.playAgain && !spectating && (
          <div className="mt-6 flex items-center justify-center gap-4">
            <button type="button" onClick={() => playAgain(view.gameId).catch((e: Error) => setActionError(e.message))} disabled={view.playAgain.voted} className="secondary-action">
              {view.playAgain.voted ? "Waiting for others" : "Play Again?"}
            </button>
            <p className="text-sm text-[#d8cfcf]">
              {view.playAgain.votes}/{view.playAgain.needed} ready
              <Countdown target={view.playAgain.readyAt} offset={clockOffset} prefix=" · next hand in " hideAtZero />
            </p>
          </div>
        )}
        {view && !canDraw && !spectating && view.toActSeat === view.you.seat && (
          <div className="mt-3 md:mt-6">
            <ActionBar
              key={`${view.toActSeat}-${view.round?.currentBet}`}
              legalActions={view.you.legalActions}
              busy={busy}
              onAction={handleAction}
            />
          </div>
        )}
      </div>
      {settingsOpen && <RoomSettings table={table} onClose={() => setSettingsOpen(false)} />}
      {confirmLeaveOpen && (
        <LeaveConfirmModal
          summary={leaveSummary}
          leaving={leaving}
          onConfirm={confirmLeave}
          onCancel={() => setConfirmLeaveOpen(false)}
        />
      )}
    </div>
  )
}

/* who won the hand and how much: "You won 120 chips", "Maya won 120 chips"; a split pot lists each share */
function winnerText(view: PlayerView): string {
  const myId = view.players[view.you.seat]?.id
  return Object.entries(view.winnings)
    .map(([id, chips]) => {
      const who = id === myId ? "You" : (view.players.find((p) => p.id === id)?.name ?? "A player")
      return `${who} won ${chips.toLocaleString()} ${chips === 1 ? "chip" : "chips"}`
    })
    .join(" · ")
}

function actionText(p: PublicPlayer): string | null {
  if (p.status === "folded") return "Folded"
  if (p.handName) return p.handName
  if (p.lastAction === "check") return "Check"
  if (p.lastAction === "call") return `Call $${p.betThisRound}`
  if (p.lastAction === "bet") return `Bet $${p.betThisRound}`
  if (p.lastAction === "raise") return `Raise $${p.betThisRound}`
  return null
}

/* tells the player what pressing Draw will do, e.g. "Discarding 2 cards" */
function discardText(discarding: number, handSize: number): string {
  if (discarding === 0) return `Keeping all ${handSize} cards`
  return `Discarding ${discarding} ${discarding === 1 ? "card" : "cards"}`
}

function Countdown({
  target,
  offset,
  className,
  prefix = "",
  hideAtZero = false,
}: {
  target: number
  offset: number
  className?: string
  prefix?: string
  hideAtZero?: boolean
}) {
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    setNow(Date.now())
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [target, offset])

  const left = secondsLeft(target, now + offset)
  if (hideAtZero && left <= 0) return null
  return <span className={className}>{prefix}{left}s</span>
}

function secondsLeft(at: number, now: number) {
  return Math.max(0, Math.ceil((at - now) / 1000))
}

function statusText(view: PlayerView): string {
  if (view.phase === "draw") {
    return view.toActSeat === view.you.seat ? "Pick cards to replace" : "Waiting for others to draw"
  }
  const toAct = view.toActSeat === null ? undefined : view.players[view.toActSeat]
  if (!toAct) return "Round over, waiting for next round"
  return toAct.seat === view.you.seat ? "Your turn" : `${toAct.name} to act`
}
