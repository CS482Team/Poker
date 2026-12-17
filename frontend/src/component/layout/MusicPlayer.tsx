"use client"

/* starts the background music on the player's first click or key press (browsers block sound before that) */
import { startMusic, stopMusic } from "@/service/SoundService"
import { usePathname } from "next/navigation"
import { useEffect } from "react"

export default function MusicPlayer() {
  const pathname = usePathname()
  const noVolumeControl = pathname === "/login" || pathname === "/signup"

  useEffect(() => {
    if (noVolumeControl) {
      stopMusic()
      return
    }
    function start() {
      startMusic()
      stop()
    }
    function stop() {
      window.removeEventListener("pointerdown", start)
      window.removeEventListener("keydown", start)
    }
    window.addEventListener("pointerdown", start)
    window.addEventListener("keydown", start)
    return stop
  }, [noVolumeControl])

  return null
}
