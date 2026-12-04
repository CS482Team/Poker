"use client"

import { useIsMobile } from "@/hook/useIsMobile"
import type { ReactNode } from "react"

interface ResponsiveViewProps {
  desktop: ReactNode
  mobile: ReactNode
}

export default function ResponsiveView({ desktop, mobile }: ResponsiveViewProps) {
  const isMobile = useIsMobile()
  return <>{isMobile ? mobile : desktop}</>
}
