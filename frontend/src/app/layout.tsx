import AuthGate from "@/component/layout/AuthGate";
import MusicPlayer from "@/component/layout/MusicPlayer";
import Nav from "@/component/layout/NavBar";
import ThemeApplier from "@/component/layout/ThemeApplier";
import MobileNav from "@/mobile/layout/MobileNav";
import ResponsiveView from "@/mobile/ResponsiveView";
import { Roboto_Condensed } from "next/font/google";
import { Suspense } from "react";
import "./globals.css";
import "./site.css";
import "../mobile/mobile.css";

const robotoCondensed = Roboto_Condensed({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
});

export const metadata = { title: "Hearts & Diamonds" };
export const viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" as const };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={robotoCondensed.className}>
      <body className="app-shell min-h-screen text-[#f5f2ef]">
        <Suspense>
          <AuthGate>
            <ResponsiveView desktop={<Nav />} mobile={<MobileNav />} />
            <ThemeApplier />
            <MusicPlayer />
            {children}
          </AuthGate>
        </Suspense>
      </body>
    </html>
  )
}