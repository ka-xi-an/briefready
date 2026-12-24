import type { Metadata, Viewport } from "next";
import { Archivo, JetBrains_Mono } from "next/font/google";
import Link from "next/link";
import { Header } from "@/components/header";
import { ToastProvider } from "@/components/ui/toast";
import "./globals.css";

const sans = Archivo({ subsets: ["latin"], variable: "--font-archivo", axes: ["wdth"], display: "swap" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jetbrains", display: "swap" });

export const metadata: Metadata = {
  title: "BriefReady: turn vague requests into crystal-clear briefs",
  description:
    "Paste a client request. Get an editable brief that keeps what the client said separate from what is still unknown.",
  icons: { icon: "/briefready-icon.svg", apple: "/briefready-icon-180.png" },
};

export const viewport: Viewport = { themeColor: "#ffd43a" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable}`}>
      <body>
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:bg-ink focus:px-3 focus:py-2 focus:text-white"
        >
          Skip to content
        </a>
        <ToastProvider>
          <Header />
          <main id="main">{children}</main>
          <footer className="on-dark no-print bg-ink text-white">
            <div className="mx-auto flex max-w-[1400px] flex-col gap-4 px-5 py-10 text-[0.92rem] md:flex-row md:items-center md:justify-between md:px-8">
              <p>
                <span className="mr-2 font-display text-[1.2rem]">BriefReady</span> Team Banished God, Round 2
                build
              </p>
              <p className="flex gap-5">
                <Link className="underline-offset-4 hover:underline" href="/improvements">
                  Improvements
                </Link>
                <Link className="underline-offset-4 hover:underline" href="/progress">
                  Progress vs Round 1
                </Link>
              </p>
            </div>
          </footer>
        </ToastProvider>
      </body>
    </html>
  );
}
