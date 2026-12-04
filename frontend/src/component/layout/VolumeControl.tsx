"use client"

/* the speaker button in the navbar: music and effects volumes, plus mute */
import Icon, { VOLUME, VOLUME_LOW, VOLUME_OFF } from "@/component/common/Icon"
import { useSoundSettings } from "@/hook/useSoundSettings"
import { playEffect, setSoundSettings } from "@/service/SoundService"
import { useEffect, useRef, useState } from "react"

export default function VolumeControl() {
  const { music, effects, muted, musicMuted } = useSoundSettings()
  const [open, setOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)
  const silent = muted || ((music === 0 || musicMuted) && effects === 0)

  useEffect(() => {
    if (!open) return
    function closeOutside(e: MouseEvent) {
      if (!menuRef.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener("mousedown", closeOutside)
    return () => document.removeEventListener("mousedown", closeOutside)
  }, [open])

  return (
    <div ref={menuRef} className="relative">
      <button type="button" aria-label={silent ? "Sound settings (muted)" : "Sound settings"} aria-expanded={open} onClick={() => setOpen(!open)} className="sound-button">
        <SpeakerIcon silent={silent} loud={Math.max(music, effects) > 0.5} />
      </button>

      {open && (
        <div className="sound-menu">
          <div className="mb-3 flex items-center justify-between">
            <p className="sound-menu-title">Sound</p>
            <button type="button" aria-label={muted ? "Unmute" : "Mute all sound"} title={muted ? "Unmute" : "Mute all sound"} onClick={() => setSoundSettings({ muted: !muted })} className="sound-mute">
              <SpeakerIcon silent={muted} loud />
            </button>
          </div>
          <div className="mb-2 flex items-center justify-between text-xs text-ink-muted">
            <span>Music</span>
            <button
              type="button"
              aria-label={musicMuted ? "Unmute music" : "Mute music"}
              disabled={muted}
              onClick={() => setSoundSettings({ musicMuted: !musicMuted })}
              className="rounded px-1.5 py-0.5 text-xs font-semibold text-ink hover:bg-white/10 disabled:opacity-40"
            >
              {musicMuted ? "Muted" : "On"}
            </button>
          </div>
          <VolumeSlider label="Music" value={musicMuted ? 0 : music} disabled={muted} onChange={(value) => setSoundSettings({ music: value, musicMuted: value === 0 })} />
          {/* a sample on release, so you can hear the level you picked */}
          <VolumeSlider label="Effects" value={effects} disabled={muted} onChange={(value) => setSoundSettings({ effects: value })} onRelease={() => playEffect("chips")} />
        </div>
      )}
    </div>
  )
}

interface SliderProps {
  label: string
  /** from 0 to 1 */
  value: number
  disabled: boolean
  onChange: (value: number) => void
  onRelease?: () => void
}

function VolumeSlider({ label, value, disabled, onChange, onRelease }: SliderProps) {
  const percent = Math.round(value * 100)
  return (
    <label className="sound-slider">
      <span className="flex justify-between">
        <span>{label}</span>
        <span className="tabular-nums text-ink-muted">{percent}%</span>
      </span>
      <input
        type="range"
        min={0}
        max={100}
        value={percent}
        disabled={disabled}
        aria-label={`${label} volume`}
        style={{ "--fill": `${percent}%` } as React.CSSProperties}
        onChange={(e) => onChange(Number(e.target.value) / 100)}
        onPointerUp={onRelease}
        onKeyUp={onRelease}
      />
    </label>
  )
}

function SpeakerIcon({ silent, loud }: { silent: boolean; loud: boolean }) {
  return <Icon d={silent ? VOLUME_OFF : loud ? VOLUME : VOLUME_LOW} size={22} />
}
