import type { Badge, BadgePlace, BadgeTimeframe } from "@shared/Badges"
import { useId } from "react"

/* metal by place: [light, dark] for the gradient */
export const METALS: Record<BadgePlace, { name: string; light: string; dark: string }> = {
  1: { name: "Gold", light: "#fbe59a", dark: "#c08a22" },
  2: { name: "Silver", light: "#f4f7fa", dark: "#8d98a3" },
  3: { name: "Bronze", light: "#f3b886", dark: "#9a5126" },
}

/* each timeframe has its own outline and symbol, so they read apart even at a glance */
const SHAPES: Record<BadgeTimeframe, string> = {
  week: "M12 1a11 11 0 1 1 0 22 11 11 0 0 1 0-22z", // round medal
  month: "M6 1h12a5 5 0 0 1 5 5v12a5 5 0 0 1-5 5H6a5 5 0 0 1-5-5V6a5 5 0 0 1 5-5z", // rounded square
  season: "M12 .8 22 4.6v7.2c0 5.8-4.1 9.9-10 11.4C6.1 21.7 2 17.6 2 11.8V4.6z", // shield
  all: "M12 .6 22 6.3v11.4l-10 5.7-10-5.7V6.3z", // hexagon
}

/* symbols drawn in a 16-unit box, filled */
const SYMBOLS: Record<BadgeTimeframe, string> = {
  week: "M3.612 15.443c-.386.198-.824-.149-.746-.592l.83-4.73L.173 6.765c-.329-.314-.158-.888.283-.95l4.898-.696L7.538.792c.197-.39.73-.39.927 0l2.184 4.327 4.898.696c.441.062.612.636.282.95l-3.522 3.356.83 4.73c.078.443-.36.79-.746.592L8 13.187l-4.389 2.256z",
  month: "M6 .278a.77.77 0 0 1 .08.858 7.2 7.2 0 0 0-.878 3.46c0 4.021 3.278 7.277 7.318 7.277q.792-.001 1.533-.16a.79.79 0 0 1 .81.316.73.73 0 0 1-.031.893A8.35 8.35 0 0 1 8.344 16C3.734 16 0 12.286 0 7.71 0 4.266 2.114 1.312 5.124.06A.75.75 0 0 1 6 .278",
  season: "M2.5.5A.5.5 0 0 1 3 0h10a.5.5 0 0 1 .5.5q0 .807-.034 1.536a3 3 0 1 1-1.133 5.89c-.79 1.865-1.878 2.777-2.833 3.011v2.173l1.425.356c.194.048.377.135.537.255L13.3 15.1a.5.5 0 0 1-.3.9H3a.5.5 0 0 1-.3-.9l1.838-1.379c.16-.12.343-.207.537-.255L6.5 13.11v-2.173c-.955-.234-2.043-1.146-2.833-3.012a3 3 0 1 1-1.132-5.89A33 33 0 0 1 2.5.5m.099 2.54a2 2 0 0 0 .72 3.935c-.333-1.05-.588-2.346-.72-3.935m10.083 3.935a2 2 0 0 0 .72-3.935c-.133 1.59-.388 2.885-.72 3.935",
  all: "M7.184 11.246A3.5 3.5 0 0 1 1 9c0-1.602 1.14-2.633 2.66-4.008C4.986 3.792 6.602 2.33 8 0c1.398 2.33 3.014 3.792 4.34 4.992C13.86 6.367 15 7.398 15 9a3.5 3.5 0 0 1-6.184 2.246 20 20 0 0 0 1.582 2.907c.231.35-.02.847-.438.847H6.04c-.419 0-.67-.497-.438-.847a20 20 0 0 0 1.582-2.907",
}

interface Props {
  badge: Badge
  size?: number
  className?: string
}

/* A leaderboard medal: its outline and symbol say the timeframe (week, month, season, all-time), its metal the place */
export default function BadgeIcon({ badge, size = 20, className = "" }: Props) {
  const id = useId()
  const metal = METALS[badge.place]
  const label = `${badge.title}, ${badge.period}`
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} role="img" aria-label={label} className={`badge-icon ${className}`}>
      <title>{label}</title>
      <defs>
        <linearGradient id={`${id}-metal`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={metal.light} />
          <stop offset="1" stopColor={metal.dark} />
        </linearGradient>
      </defs>
      <path d={SHAPES[badge.timeframe]} fill={`url(#${id}-metal)`} stroke="#2a1d14" strokeWidth="1.2" strokeLinejoin="round" />
      <g transform="translate(5.4 5.4) scale(0.825)" fill="#3b2610" stroke="#3b2610" strokeWidth="0.4" strokeLinejoin="round">
        <path d={SYMBOLS[badge.timeframe]} fillRule="evenodd" />
      </g>
    </svg>
  )
}

/* the medal pinned to the corner of an avatar; the parent must be positioned */
export function AvatarBadge({ badge, size = 22, className = "" }: { badge: Badge | null | undefined; size?: number; className?: string }) {
  if (!badge) return null
  return <BadgeIcon badge={badge} size={size} className={`avatar-badge ${className}`} />
}
