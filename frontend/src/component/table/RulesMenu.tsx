"use client"

import Icon, { BOOK, CROSS } from "@/component/common/Icon"
import { cardImage, cardLabel } from "@/util/Card"
import { HAND_RANKINGS } from "@/util/HandRankings"
import Image from "next/image"
import { useEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { useIsMobile } from "@/hook/useIsMobile"

const STEPS = [
  ["Ante", "Everyone pays into the pot."],
  ["Deal", "You get five private cards."],
  ["First bets", "Starts after the dealer (D)."],
  ["Draw", "Swap up to five cards, once."],
  ["Second bets", "Bet again, same order."],
  ["Showdown", "Best hand left wins the pot."],
]

const ACTIONS = [
  ["Check", "Pass, if nobody has bet."],
  ["Bet", "Put in the minimum or more."],
  ["Call", "Match the current bet."],
  ["Raise", "Bet more than that."],
  ["Fold", "Give up the hand."],
]

const NOTES = [
  "If everyone else folds, you win.",
  "You can go all-in at any bet.",
  "Aces are high or low in a straight.",
  "Out of time: you check, or fold.",
]

type Section = "rankings" | "rules"

/* the Rules button, and the panel it opens beside the game: the hand rankings and how a game goes.
   The panel is always on the page so it can slide both ways, and outside the table so it doesn't shrink with it */
const BASE_W = 422
const BASE_H = 610

export default function RulesMenu() {
  const isMobile = useIsMobile()
  const [open, setOpen] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const [section, setSection] = useState<Section>("rankings")
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null)
  const [scale, setScale] = useState(520 / BASE_H)
  const panelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    function closeOnEscape(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false)
    }
    document.addEventListener("keydown", closeOnEscape)
    return () => document.removeEventListener("keydown", closeOnEscape)
  }, [open])

  function startDrag(e: React.PointerEvent<HTMLDivElement>) {
    if ((e.target as HTMLElement).closest("button")) return
    const el = panelRef.current
    if (!el) return
    e.preventDefault()
    const rect = el.getBoundingClientRect()
    const ox = e.clientX - rect.left
    const oy = e.clientY - rect.top
    setPos({ x: rect.left, y: rect.top })

    function onMove(ev: PointerEvent) {
      const maxX = Math.max(8, window.innerWidth - rect.width - 8)
      const maxY = Math.max(8, window.innerHeight - rect.height - 8)
      setPos({
        x: Math.min(Math.max(8, ev.clientX - ox), maxX),
        y: Math.min(Math.max(8, ev.clientY - oy), maxY),
      })
    }

    function onUp() {
      window.removeEventListener("pointermove", onMove)
      window.removeEventListener("pointerup", onUp)
    }

    window.addEventListener("pointermove", onMove)
    window.addEventListener("pointerup", onUp)
  }

  function startResize(e: React.PointerEvent<HTMLDivElement>) {
    const el = panelRef.current
    if (!el) return
    e.preventDefault()
    e.stopPropagation()
    const rect = el.getBoundingClientRect()
    const startX = e.clientX
    const startY = e.clientY
    const startScale = scale
    setPos((prev) => prev ?? { x: rect.left, y: rect.top })

    function onMove(ev: PointerEvent) {
      const dx = (ev.clientX - startX) / BASE_W
      const dy = (ev.clientY - startY) / BASE_H
      const maxScale = Math.min(1.8, (window.innerWidth - 16) / BASE_W, (window.innerHeight - 16) / BASE_H)
      const next = Math.min(Math.max(0.55, startScale + Math.max(dx, dy)), maxScale)
      setScale(next)
    }

    function onUp() {
      window.removeEventListener("pointermove", onMove)
      window.removeEventListener("pointerup", onUp)
    }

    window.addEventListener("pointermove", onMove)
    window.addEventListener("pointerup", onUp)
  }

  return (
    <>
      <button type="button" title="Guide" aria-expanded={open} onClick={() => { setLoaded(true); setOpen(!open) }} className="rules-button">
        <Icon d={BOOK} size={18} />
        <span>Guide</span>
      </button>
      {createPortal(
        <div
          ref={panelRef}
          role="dialog"
          aria-label="How to play"
          aria-hidden={!open}
          inert={!open}
          style={isMobile ? undefined : {
            width: BASE_W * scale,
            height: BASE_H * scale,
            ...(pos ? { left: pos.x, top: pos.y, right: "auto", translate: "none" } : {}),
          }}
          className={`rules-menu ${open ? "open" : ""}`}
        >
          <div className="rules-stage" style={isMobile ? undefined : { width: BASE_W, height: BASE_H, transform: `scale(${scale})` }}>
            <div className="rules-head" onPointerDown={isMobile ? undefined : startDrag}>
              <span className="mr-1.5 flex items-center text-[#9e9393]">
                <Icon d={BOOK} size={17} />
              </span>
              <SectionButton label="Hand Rankings" selected={section === "rankings"} onClick={() => setSection("rankings")} />
              <SectionButton label="Rules" selected={section === "rules"} onClick={() => setSection("rules")} />
              <button type="button" onClick={() => setOpen(false)} aria-label="Close" className="ml-auto rounded p-1 text-[#b5a9a9] transition hover:bg-white/10 hover:text-white">
                <Icon d={CROSS} size={16} />
              </button>
            </div>
            <div className="rules-body">{loaded && (section === "rankings" ? <Rankings /> : <Rules />)}</div>
          </div>
          {!isMobile && <div className="rules-resize" onPointerDown={startResize} aria-hidden="true" />}
        </div>,
        document.body,
      )}
    </>
  )
}

function SectionButton({ label, selected, onClick }: { label: string; selected: boolean; onClick: () => void }) {
  return (
    <button type="button" aria-pressed={selected} onClick={onClick} className={`rules-section ${selected ? "selected" : ""}`}>
      {label}
    </button>
  )
}

function Rankings() {
  return (
    <ol className="rules-list">
      {HAND_RANKINGS.map((ranking) => (
        <li key={ranking.name} className="rules-hand">
          <div className="rules-cards">
            {ranking.cards.map((card, n) => (
              <Image key={cardLabel(card)} src={cardImage(card)} alt={cardLabel(card)} width={32} height={45} unoptimized className={n < ranking.counts ? "rules-card" : "rules-card kicker"} />
            ))}
          </div>
          <span className="rules-name">{ranking.name}</span>
        </li>
      ))}
    </ol>
  )
}

function Rules() {
  return (
    <div className="rules-text">
      <section className="rules-block">
        <h3>Order of the game</h3>
        <ol className="rules-steps">
          {STEPS.map(([name, text], i) => (
            <li key={name} className="rules-step">
              <span className="rules-step-num">{i + 1}</span>
              <div>
                <b>{name}.</b> <span>{text}</span>
              </div>
            </li>
          ))}
        </ol>
      </section>
      <section className="rules-block">
        <h3>Actions</h3>
        <dl className="rules-actions">
          {ACTIONS.map(([name, text]) => (
            <div key={name} className="rules-action-row">
              <dt>{name}</dt>
              <dd>{text}</dd>
            </div>
          ))}
        </dl>
      </section>
      <section className="rules-block">
        <h3>Good to know</h3>
        <ul className="rules-notes">
          {NOTES.map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
      </section>
    </div>
  )
}
