import type { Metadata, Viewport } from "next";
import { Passion_One, Press_Start_2P, Rubik } from "next/font/google";
import Hud from "@/components/Hud";
import FxLayer from "@/components/FxLayer";
import Navigator from "@/components/Navigator";
import "./globals.css";

const pixel = Press_Start_2P({ weight: "400", subsets: ["latin"], variable: "--font-pixel" });
const display = Passion_One({ weight: ["700", "900"], subsets: ["latin"], variable: "--font-display" });
const body = Rubik({ subsets: ["latin"], variable: "--font-body" });

export const metadata: Metadata = {
  title: "Play Anything",
  description: "Party and board games on one device. Pick a game and play.",
  icons: "/icon.svg",
};

export const viewport: Viewport = {
  themeColor: "#0c0a1d",
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${pixel.variable} ${body.variable} ${display.variable}`}>
      <body>
        <Hud />
        <div id="shake">{children}</div>
        <footer className="site-footer">
          <span className="logo">▶ PLAY<span>ANYTHING</span></span>
          <span>Party and board games for one screen. No accounts, no downloads.</span>
          <a href="https://github.com/praanjalpanda/play-anything">Source on GitHub</a>
        </footer>
        <FxLayer />
        <Navigator />
      </body>
    </html>
  );
}
