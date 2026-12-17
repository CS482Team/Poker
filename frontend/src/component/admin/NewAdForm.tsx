"use client"

import ImagePicker from "@/component/common/ImagePicker"
import { createAd } from "@/service/AdminService"
import { useState } from "react"

const labelClass = "grid gap-1.5 text-sm text-[#b5a9a9]"
const inputClass = "w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-[#f5f2ef] [color-scheme:dark]"
const numberClass = `${inputClass} [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none`

export default function NewAdForm({ onCancel, onCreated }: { onCancel: () => void; onCreated: () => void }) {
  const [title, setTitle] = useState("")
  const [rewardAmount, setRewardAmount] = useState(500)
  const [imageUrl, setImageUrl] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    try {
      await createAd({ title, rewardAmount, imageUrl })
      onCreated()
    } catch (err) {
      setError((err as Error).message)
    }
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4">
      <form onSubmit={submit} className="w-full max-w-[460px] rounded-lg border border-black/70 bg-[#181414] text-[#f5f2ef] shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <h2 className="text-xl font-bold">New Ad</h2>
          <button type="button" onClick={onCancel} aria-label="Close" className="text-2xl text-[#b5a9a9]">
            ×
          </button>
        </div>
        <div className="grid grid-cols-[minmax(0,1fr)_120px] gap-3 p-4">
          <label className={labelClass}>
            Title
            <input required value={title} onChange={(e) => setTitle(e.target.value)} className={inputClass} />
          </label>
          <label className={labelClass}>
            Reward (chips)
            <input type="number" min={0} required value={rewardAmount} onChange={(e) => setRewardAmount(Number(e.target.value))} className={numberClass} />
          </label>
          <div className={`${labelClass} col-span-2`}>
            Image
            <ImagePicker imageUrl={imageUrl} onChange={setImageUrl} className="aspect-video w-full">
              Choose image
            </ImagePicker>
          </div>
          {error && <p className="col-span-2 text-sm text-red-400">{error}</p>}
          <div className="col-span-2 mt-1 flex justify-end">
            <button type="submit" className="primary-action">
              Create
            </button>
          </div>
        </div>
      </form>
    </div>
  )
}
