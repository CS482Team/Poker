"use client"

import Avatar from "@/component/cosmetic/Avatar"
import { AvatarBadge } from "@/component/badge/BadgeIcon"
import Icon, { FRIENDS_FILLED, HOME_FILLED, SHOP_FILLED, SPADE_FILLED, TROPHY_FILLED, USER } from "@/component/common/Icon"
import BalanceDisplay from "@/component/layout/BalanceDisplay"
import VolumeControl from "@/component/layout/VolumeControl"
import { useMyLoadout } from "@/hook/useMyLoadout"
import MobileProfileSheet from "@/mobile/layout/MobileProfileSheet"
import { isAdmin } from "@/service/AdminService"
import { getCurrentTableId } from "@/service/CurrentTableService"
import { fetchFriends } from "@/service/FriendService"
import { fetchMyProfile } from "@/service/ProfileService"
import { watchTable } from "@/service/SocketService"
import { isGuest } from "@/service/UserService"
import { type Badge, featuredBadge } from "@shared/Badges"
import Image from "next/image"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useEffect, useState, type CSSProperties } from "react"

export default function MobileNav() {
  const pathname = usePathname()
  const [tableId, setTableId] = useState<string | null>(null)
  const [myTurn, setMyTurn] = useState(false)
  const [sheetOpen, setSheetOpen] = useState(false)
  const [admin, setAdmin] = useState(false)
  const [picture, setPicture] = useState<string | null>(null)
  const [requests, setRequests] = useState(0)
  const [badge, setBadge] = useState<Badge | null>(null)
  const loadout = useMyLoadout()

  useEffect(() => setTableId(getCurrentTableId()), [pathname])

  useEffect(() => {
    setMyTurn(false)
    if (!tableId) return
    return watchTable(tableId, () => {}, (view) => setMyTurn(!!view && view.you.seat >= 0 && view.toActSeat === view.you.seat))
  }, [tableId])

  const onAuthPage = pathname === "/login" || pathname === "/signup"

  useEffect(() => {
    if (onAuthPage) {
      setAdmin(false)
      setPicture(null)
      setBadge(null)
      return
    }
    if (isGuest()) {
      setAdmin(false)
    } else {
      isAdmin().then(setAdmin).catch(() => setAdmin(false))
    }
    fetchMyProfile()
      .then((profile) => {
        setPicture(profile.avatarUrl)
        setBadge(featuredBadge(profile.badges ?? []))
      })
      .catch(() => {
        setPicture(null)
        setBadge(null)
      })
  }, [onAuthPage])

  useEffect(() => {
    if (onAuthPage || isGuest()) return
    fetchFriends()
      .then((list) => setRequests(list.incoming.length))
      .catch(() => setRequests(0))
  }, [sheetOpen, onAuthPage])

  if (onAuthPage) return null

  const avatarUrl = loadout.avatar?.assetUrl ?? picture
  const border = loadout.avatar_border
  const ring = border ? ({ borderColor: border.style.color, "--ring": border.style.color } as CSSProperties) : undefined
  const ringAnimation = border?.style.animation ? `animate-${border.style.animation}` : ""
  const inTable = pathname.startsWith("/table")

  return (
    <>
      <header className="site-header m-top-bar">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <Link href="/" aria-label="Hearts & Diamonds, back to the lobby" className="nav-mark flex min-w-0 items-center gap-1.5 rounded-md text-xl leading-none">
              <Image src="/logo.svg" alt="" width={20} height={20} unoptimized />
              H&amp;D
            </Link>
            <VolumeControl />
          </div>
          <div className="flex items-center gap-2">
            <BalanceDisplay />
            <button
              type="button"
              aria-label={requests > 0 ? `Profile menu, ${requests} friend request${requests === 1 ? "" : "s"}` : "Profile menu"}
              onClick={() => setSheetOpen(true)}
              className={`avatar-initial relative ${ringAnimation}`}
              style={ring}
            >
              {avatarUrl ? <Avatar username="" url={avatarUrl} /> : <Icon d={USER} size={20} />}
              {requests > 0 && <span aria-hidden className="absolute -top-0.5 -right-0.5 size-2.5 rounded-full border-2 border-[#1e1a1a] bg-red-500" />}
              <AvatarBadge badge={badge} size={15} />
            </button>
          </div>
        </div>
      </header>

      <nav aria-label="Mobile navigation" className="m-bottom-nav">
        <Link href="/" className={pathname === "/" ? "nav-tab active" : "nav-tab"}>
          <Icon d={HOME_FILLED} size={21} />
          Lobby
        </Link>
        {tableId && (
          <Link href={`/table/${tableId}`} className={inTable ? "nav-tab active" : "nav-tab"}>
            <Icon d={SPADE_FILLED} size={20} box={16} />
            Table
            {myTurn && !inTable && <span role="img" aria-label="Your turn" className="turn-dot" />}
          </Link>
        )}
        <Link href="/leaderboard" className={pathname === "/leaderboard" ? "nav-tab active" : "nav-tab"}>
          <Icon d={TROPHY_FILLED} size={21} />
          Ranks
        </Link>
        <Link href="/shop" className={pathname.startsWith("/shop") ? "nav-tab active" : "nav-tab"}>
          <Icon d={SHOP_FILLED} size={21} />
          Shop
        </Link>
        <Link href="/friends" className={pathname === "/friends" ? "nav-tab active" : "nav-tab"}>
          <Icon d={FRIENDS_FILLED} size={21} />
          Friends
          {requests > 0 && (
            <span aria-label={`${requests} friend request${requests === 1 ? "" : "s"}`} className="absolute top-1.5 left-[calc(50%+12px)] size-2.5 rounded-full bg-red-500" />
          )}
        </Link>
      </nav>

      <MobileProfileSheet open={sheetOpen} onClose={() => setSheetOpen(false)} requests={requests} admin={admin} />
    </>
  )
}
