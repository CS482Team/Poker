import AdBanner from "@/component/ads/AdBanner"
import Shop from "@/component/shop/Shop"

export const metadata = { title: "Shop" }

export default function ShopPage() {
  return (
    <>
      <AdBanner />
      <Shop />
    </>
  )
}
