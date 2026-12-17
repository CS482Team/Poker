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
      <div role="dialog" aria-label={title} className="w-full max-w-[400px] rounded-lg border border-black/80 bg-[#181414] text-[#f5f2ef] shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_20px_50px_rgba(0,0,0,0.65)]">
        <div className="flex items-center justify-between gap-4 border-b border-white/10 px-5 py-3.5">
          <h2 className="text-lg font-bold tracking-tight">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            aria-label="Close"
            className="grid size-8 shrink-0 place-items-center rounded-md text-xl leading-none text-[#9e9393] transition-colors hover:bg-white/10 hover:text-[#f5f2ef]"
          >
            ×
          </button>
        </div>
        <div className="grid gap-5 p-5">
          {children}
          {confirmLabel && onConfirm && (
            <div className="flex justify-end gap-2.5">
              <button type="button" onClick={onClose} disabled={busy} className="secondary-action">
                Cancel
              </button>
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
