"use client"

import type { Ad } from "@shared/Ad"
import type { PromoEvent } from "@shared/Event"
import AdWatchModal from "@/component/ads/AdWatchModal"
import Icon, { WATCH } from "@/component/common/Icon"
import PromoModal from "@/component/ads/PromoModal"
import { fetchActiveAds } from "@/service/AdService"
import { fetchActiveEvent } from "@/service/EventService"
import { useIsMobile } from "@/hook/useIsMobile"
import { useEffect, useState } from "react"

export default function AdBanner() {
  const isMobile = useIsMobile()
  const [showRails, setShowRails] = useState(() =>
    typeof window !== "undefined" && typeof window.matchMedia === "function"
      ? window.matchMedia("(min-width: 1760px)").matches
      : true,
  )
  const [sideAds, setSideAds] = useState<Ad[]>([])
  const [event, setEvent] = useState<PromoEvent | null>(null)
  const [watching, setWatching] = useState<Ad | null>(null)
  const [showingEvent, setShowingEvent] = useState(false)

  useEffect(() => {
    const query = typeof window.matchMedia === "function" ? window.matchMedia("(min-width: 1760px)") : null
    if (!query) return
    setShowRails(query.matches)
    const update = () => setShowRails(query.matches)
    query.addEventListener("change", update)
    return () => query.removeEventListener("change", update)
  }, [])

  useEffect(() => {
    fetchActiveAds()
      .then((ads) => {
        if (ads.length === 0) return
        const first = Math.floor(Math.random() * ads.length)
        setSideAds([ads[first]!, ads[(first + 1) % ads.length]!])
      })
      .catch(() => setSideAds([]))
    fetchActiveEvent()
      .then(setEvent)
      .catch(() => setEvent(null))
  }, [])

  const phoneAd = sideAds[0]

  return (
    <>
      {isMobile && phoneAd && (
        <div className="banner-row">
          <button type="button" onClick={() => setWatching(phoneAd)} className="panel phone-ad">
            {phoneAd.imageUrl && <img src={phoneAd.imageUrl} alt="" className="phone-ad-thumb" />}
            <span className="min-w-0 flex-1">
              <span className="block text-[9px] font-bold uppercase tracking-[.16em] text-[#8f8b8b]">Advertisement</span>
              <strong className="mt-0.5 block truncate text-[15px] font-semibold leading-tight text-[#f5f2ef]">{phoneAd.title}</strong>
            </span>
            <span className="secondary-action small phone-ad-reward">
              <span className="chip" aria-hidden />
              +{phoneAd.rewardAmount}
            </span>
          </button>
        </div>
      )}
      {event && (
        <div className="banner-row">
          <button type="button" onClick={() => setShowingEvent(true)} className="ad-banner promo-banner cursor-pointer transition hover:brightness-105">
            <p className="text-xs font-bold uppercase tracking-[.18em] text-[#4a4444]">{event.name}</p>
            <p className="text-lg font-bold tracking-[.1em] text-[#121010]">{event.multiplier}X Chip Multiplier</p>
          </button>
        </div>
      )}
      {showingEvent && event && <PromoModal event={event} onClose={() => setShowingEvent(false)} />}
      {showRails && sideAds.map((ad, i) => (
        <button key={i} type="button" onClick={() => setWatching(ad)} className={`ad-banner ad-rail ${i === 0 ? "left" : "right"} cursor-pointer transition`}>
          <p className="text-[12px] font-bold uppercase tracking-[.18em] text-white/60">Advertisement</p>
          {ad.imageUrl && <img src={ad.imageUrl} alt="" className="w-full rounded-md" />}
          <p className="max-w-[9em] text-center text-base font-semibold leading-relaxed tracking-[.12em] text-balance text-[#e2dada]">{ad.title}</p>
          <p className="flex w-full items-center justify-center gap-2 rounded-md border border-white/10 bg-white/[.08] py-2 text-[13px] font-semibold uppercase tracking-[.14em] text-[#cfcccc]">
            <Icon d={WATCH} size={16} />+{ad.rewardAmount} chips
          </p>
        </button>
      ))}
      {watching && <AdWatchModal ad={watching} onClose={() => setWatching(null)} />}
    </>
  )
}
