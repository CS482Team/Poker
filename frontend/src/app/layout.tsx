import GuestSession from "@/component/layout/GuestSession";
import MusicPlayer from "@/component/layout/MusicPlayer";
import Nav from "@/component/layout/NavBar";
import ThemeApplier from "@/component/layout/ThemeApplier";
import MobileNav from "@/mobile/layout/MobileNav";
import ResponsiveView from "@/mobile/ResponsiveView";
import { Suspense } from "react";
import "./globals.css";
import "./site.css";
import "../mobile/mobile.css";

export const metadata = { title: "Hearts & Diamonds" };
export const viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" as const };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body className="app-shell min-h-screen text-[#f5f2ef]">
        <Suspense>
          <ResponsiveView desktop={<Nav />} mobile={<MobileNav />} />
          <GuestSession />
          <ThemeApplier />
          <MusicPlayer />
        </Suspense>
        {children}
      </body>
    </html>
  )
}