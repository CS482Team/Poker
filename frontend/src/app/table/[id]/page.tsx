import AdBanner from "@/component/ads/AdBanner"
import GameTable from "@/component/table/GameTable"
import { Suspense } from "react"

export const metadata = { title: "Game" }

async function Content({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return (
    <>
      <AdBanner />
      <div className="table-fit">
        <GameTable id={id} />
      </div>
    </>
  )
}

export default function TablePage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense>
      <Content params={params} />
    </Suspense>
  )
}
