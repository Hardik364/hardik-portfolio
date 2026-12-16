import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Instrument_Serif } from "next/font/google";
import "./globals.css";
import { Cursor, Nav, ScrollProgress, SoundBridge } from "@/components/chrome";
import { CommandMenu } from "@/components/command-menu";
import { Providers } from "@/components/providers";
import { siteUrl } from "@/lib/site";

const geist = Geist({ subsets: ["latin"], variable: "--font-geist", display: "swap" });
const geistMono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono", display: "swap" });
const instrument = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-instrument",
  display: "swap",
});

const title = "Hardik Bajaj — Full-stack engineer";
const description =
  "Full-stack engineer building real-time systems, AI voice agents and well-tested web products. Available for freelance and full-time roles.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title,
  description,
  keywords: [
    "Hardik Bajaj", "full-stack developer", "Next.js", "React", "Node.js", "WebRTC",
    "real-time", "AI voice agent", "SDET", "Playwright", "freelance developer", "India",
  ],
  authors: [{ name: "Hardik Bajaj", url: "https://github.com/Hardik364" }],
  openGraph: { title, description, type: "website", siteName: "Hardik Bajaj" },
  twitter: { card: "summary_large_image", title, description },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f3f1ec" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0a0b" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geist.variable} ${geistMono.variable} ${instrument.variable}`}
    >
      <head>
        {/* Skip the intro on repeat visits in this tab, before first paint. */}
        <script
          dangerouslySetInnerHTML={{
            __html: "try{if(sessionStorage.getItem('hb-loaded'))document.documentElement.dataset.seen='1'}catch(e){}",
          }}
        />
      </head>
      <body>
        <Providers>
          <Cursor />
          <ScrollProgress />
          <Nav />
          <CommandMenu />
          <SoundBridge />
          {children}
        </Providers>
        <div className="grain" aria-hidden />
      </body>
    </html>
  );
}
