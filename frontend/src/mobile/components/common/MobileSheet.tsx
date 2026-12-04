"use client"

import type { ReactNode } from "react"

interface MobileSheetProps {
  title: string
  onClose: () => void
  disabled?: boolean
  headerRight?: ReactNode
  bodyClass?: string
  children: ReactNode
}

export default function MobileSheet({ title, onClose, disabled, headerRight, bodyClass = "grid gap-4 p-5", children }: MobileSheetProps) {
  return (
    <div
      className="m-sheet-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget && !disabled) onClose()
      }}
    >
      <div role="dialog" aria-label={title} className="m-sheet">
        <div className="m-sheet-handle" />
        <div className="flex shrink-0 items-center justify-between border-b border-white/10 px-5 py-4">
          <h2 className="truncate text-xl font-bold">{title}</h2>
          <div className="flex items-center gap-2">
            {headerRight}
            <button type="button" onClick={onClose} disabled={disabled} aria-label="Close" className="text-2xl text-[#b5a9a9]">
              ×
            </button>
          </div>
        </div>
        <div className={`min-h-0 flex-1 overflow-y-auto ${bodyClass}`}>{children}</div>
      </div>
    </div>
  )
}
