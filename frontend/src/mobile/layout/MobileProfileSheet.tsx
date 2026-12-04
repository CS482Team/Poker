"use client"

import { supabase } from "@/app/supabaseClient"
import Modal from "@/component/common/Modal"
import Icon, { FRIENDS, ITEMS, LEAVE, SHIELD, USER } from "@/component/common/Icon"
import MobileSheet from "@/mobile/components/common/MobileSheet"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"

interface MobileProfileSheetProps {
  open: boolean
  onClose: () => void
  requests: number
  admin: boolean
}

export default function MobileProfileSheet({ open, onClose, requests, admin }: MobileProfileSheetProps) {
  const router = useRouter()
  const [confirmingLogOut, setConfirmingLogOut] = useState(false)

  if (!open) return null

  async function logOut() {
    await supabase.auth.signOut()
    onClose()
    router.push("/login")
  }

  return (
    <>
      <MobileSheet title="Profile" onClose={onClose} bodyClass="profile-menu">
        <Link href="/profile" onClick={onClose}>
          <Icon d={USER} />
          Profile
        </Link>
        <Link href="/friends" onClick={onClose}>
          <Icon d={FRIENDS} />
          Friends
          {requests > 0 && (
            <span aria-label={`${requests} friend request${requests === 1 ? "" : "s"}`} className="ml-auto rounded-full bg-red-500 px-1.5 text-xs font-semibold text-white">
              {requests}
            </span>
          )}
        </Link>
        <Link href="/shop/my-items" onClick={onClose}>
          <Icon d={ITEMS} />
          My Items
        </Link>
        {admin && (
          <Link href="/admin" onClick={onClose}>
            <Icon d={SHIELD} />
            Admin
          </Link>
        )}
        <button type="button" className="sign-out" onClick={() => setConfirmingLogOut(true)}>
          <Icon d={LEAVE} />
          Log out
        </button>
      </MobileSheet>
      {confirmingLogOut && (
        <Modal title="Log out?" confirmLabel="Log out" danger onConfirm={logOut} onClose={() => setConfirmingLogOut(false)}>
          <p className="text-sm leading-relaxed text-[#d8cfcf]">You&apos;ll be signed out of this browser. Any table you&apos;re sitting at will cash you out.</p>
        </Modal>
      )}
    </>
  )
}
