import AdBanner from "@/component/ads/AdBanner"
import MyItemsPage from "@/component/shop/MyItemsPage"

export const metadata = { title: "My Items" }

export default function MyItems() {
  return (
    <>
      <AdBanner />
      <MyItemsPage />
    </>
  )
}
