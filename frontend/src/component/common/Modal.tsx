"use client"

import type { ReactNode } from "react"

interface Props {
  title: string
  onClose: () => void
  busy?: boolean
  confirmLabel?: string
  onConfirm?: () => void
  danger?: boolean
  children: ReactNode
}

export default function Modal({ title, onClose, busy, confirmLabel, onConfirm, danger, children }: Props) {
  return (
    <div
      className="fixed inset-0 z-80 grid place-items-center bg-black/65 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy) onClose()
      }}
    >
      <div role="dialog" aria-label={title} className="w-full max-w-[420px] rounded-lg border border-black/70 bg-[#181414] text-[#f5f2ef] shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <h2 className="text-xl font-bold">{title}</h2>
          <button type="button" onClick={onClose} disabled={busy} aria-label="Close" className="text-2xl text-[#b5a9a9]">
            ×
          </button>
        </div>
        <div className="grid gap-4 p-5">
          {children}
          {confirmLabel && onConfirm && (
            <div className="flex justify-end">
              <button type="button" autoFocus onClick={onConfirm} disabled={busy} className={`primary-action ${danger ? "danger" : ""}`}>
                {confirmLabel}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
