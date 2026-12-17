"use client"

import Modal from "@/component/common/Modal"
import type { LeaveLossSummary } from "@/util/TableSeats"

interface Props {
  summary: LeaveLossSummary
  leaving: boolean
  onConfirm: () => void
  onCancel: () => void
}

export default function LeaveConfirmModal({ summary, leaving, onConfirm, onCancel }: Props) {
  return (
    <Modal
      title="Leave table?"
      busy={leaving}
      onClose={onCancel}
      onConfirm={onConfirm}
      danger
      confirmLabel={leaving ? "Leaving…" : "Leave"}
    >
      <p className="text-sm leading-relaxed text-[#d8cfcf]">
        You&apos;ll fold and lose the <strong className="font-bold text-[#ff6b6b]">${summary.contributed.toLocaleString()}</strong> you&apos;ve put in,
        plus a shot at the <strong className="font-bold text-white">${summary.potAtRisk.toLocaleString()}</strong> pot.
      </p>
    </Modal>
  )
}
