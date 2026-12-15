import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Play Anything",
  description: "Party and board games on one device. Pick a game and play.",
  icons: "/icon.svg",
};

export const viewport: Viewport = {
  themeColor: "#14161c",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
