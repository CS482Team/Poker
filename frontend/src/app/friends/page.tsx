import AdBanner from "@/component/ads/AdBanner"
import FriendsPage from "@/component/friends/FriendsPage"

export const metadata = { title: "Friends" }

export default function Friends() {
  return (
    <>
      <AdBanner />
      <FriendsPage />
    </>
  )
}
