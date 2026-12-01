"use client"

import { cardImage, cardLabel } from "@/util/Card"
import { HAND_RANKINGS } from "@/util/HandRankings"
import Image from "next/image"
import { useEffect, useState } from "react"
import { createPortal } from "react-dom"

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
export default function RulesMenu() {
  const [open, setOpen] = useState(false)
  const [section, setSection] = useState<Section>("rankings")

  // Next hides the page you leave instead of removing it, so close the panel on the way out
  useEffect(() => () => setOpen(false), [])

  useEffect(() => {
    if (!open) return
    function closeOnEscape(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false)
    }
    document.addEventListener("keydown", closeOnEscape)
    return () => document.removeEventListener("keydown", closeOnEscape)
  }, [open])

  return (
    <>
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="rules-button">
        Rules
      </button>
      {createPortal(
        <div role="dialog" aria-label="How to play" aria-hidden={!open} inert={!open} className={`rules-menu ${open ? "open" : ""}`}>
          <div className="rules-head">
            <SectionButton label="Hand Rankings" selected={section === "rankings"} onClick={() => setSection("rankings")} />
            <SectionButton label="Rules" selected={section === "rules"} onClick={() => setSection("rules")} />
            <button type="button" onClick={() => setOpen(false)} aria-label="Close" className="ml-auto text-2xl leading-none text-[#b5a9a9] hover:text-white">
              ×
            </button>
          </div>
          <div className="rules-body">{section === "rankings" ? <Rankings /> : <Rules />}</div>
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
    <>
      <p className="rules-note">Best to worst. Faded cards only break ties.</p>
      <ol>
        {HAND_RANKINGS.map((ranking, i) => (
          <li key={ranking.name} className="rules-hand">
            <span className="rules-number">{i + 1}</span>
            <div className="flex shrink-0 gap-1">
              {ranking.cards.map((card, n) => (
                <Image key={cardLabel(card)} src={cardImage(card)} alt={cardLabel(card)} width={32} height={45} unoptimized className={n < ranking.counts ? "rounded-sm" : "rounded-sm opacity-35"} />
              ))}
            </div>
            <div className="min-w-0">
              <p className="rules-name">{ranking.name}</p>
              <p className="rules-note">{ranking.description}</p>
            </div>
          </li>
        ))}
      </ol>
    </>
  )
}

function Rules() {
  return (
    <div className="rules-text">
      <h3>Order of the game</h3>
      <ol className="grid gap-1">
        {STEPS.map(([name, text], i) => (
          <li key={name} className="flex gap-2.5">
            <span className="rules-number">{i + 1}</span>
            <p>
              <b>{name}.</b> <span className="text-[#d8cfcf]">{text}</span>
            </p>
          </li>
        ))}
      </ol>
      <h3>Your moves</h3>
      <dl className="grid grid-cols-[4.2rem_1fr] gap-y-0.5">
        {ACTIONS.map(([name, text]) => (
          <div key={name} className="contents">
            <dt className="font-semibold">{name}</dt>
            <dd className="text-[#d8cfcf]">{text}</dd>
          </div>
        ))}
      </dl>
      <h3>Good to know</h3>
      <ul className="grid list-disc gap-0.5 pl-5 text-[#d8cfcf]">
        {NOTES.map((note) => (
          <li key={note}>{note}</li>
        ))}
      </ul>
    </div>
  )
}
