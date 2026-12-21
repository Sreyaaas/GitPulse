import type { Metadata } from "next";
import { IBM_Plex_Sans, IBM_Plex_Mono } from "next/font/google";
import { ThemeProvider } from "@/components/shared/ThemeProvider";
import CommandPalette from "@/components/shared/CommandPalette";
import "../styles/globals.css";

const ibmPlexSans = IBM_Plex_Sans({
  subsets: ["latin"],
  variable: "--font-ibm-plex-sans",
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  variable: "--font-ibm-plex-mono",
  weight: ["400", "500", "600"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "GitPulse — GitHub Profile Inspector",
    template: "%s · GitPulse",
  },
  description:
    "Inspect public GitHub profiles, repository hygiene, language footprint by repo or KB, event cadence, side-by-side comparisons, and embeddable SVG README cards.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${ibmPlexSans.variable} ${ibmPlexMono.variable}`}
      suppressHydrationWarning
    >
      <body
        className="antialiased min-h-screen bg-[var(--bg)] text-[var(--ink)]"
        suppressHydrationWarning
      >
        <ThemeProvider>
          <CommandPalette />
          <div className="min-h-screen flex flex-col">{children}</div>
        </ThemeProvider>
      </body>
    </html>
  );
}