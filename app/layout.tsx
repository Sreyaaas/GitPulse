import type { Metadata, Viewport } from "next";
import { Bagel_Fat_One, Familjen_Grotesk } from "next/font/google";
import { EggProvider } from "@/components/Eggs";
import "./globals.css";

const display = Bagel_Fat_One({ weight: "400", subsets: ["latin"], variable: "--font-display", display: "swap" });
const body = Familjen_Grotesk({ subsets: ["latin"], variable: "--font-body", display: "swap" });

const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;

export const metadata: Metadata = {
  metadataBase: new URL(host ? `https://${host}` : "http://localhost:3400"),
  title: { default: "GitPulse: your GitHub has a beat", template: "%s on GitPulse" },
  description:
    "Type a GitHub username and play their year. The contribution graph becomes a drum machine, next to a profile checkup, a standup writer and open issues to pick up.",
};
export const viewport: Viewport = { themeColor: "#ff9fd0", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`} suppressHydrationWarning>
      <head>
        {/* Applied before paint so a saved "lights off" never flashes. */}
        <script dangerouslySetInnerHTML={{ __html: `try{if(localStorage.gp_lamp==='"off"')document.documentElement.dataset.lights="off"}catch(e){}` }} />
      </head>
      <body>
        <EggProvider>{children}</EggProvider>
      </body>
    </html>
  );
}
