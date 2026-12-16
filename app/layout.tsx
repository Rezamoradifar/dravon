import type { Metadata, Viewport } from "next";
import { Inter, Vazirmatn } from "next/font/google";
import Script from "next/script";

import "./globals.css";
import "./panel-black.css";
import { Providers } from "./providers";
import { AppShell } from "@/components/layout/app-shell";
import { FloatingLights } from "@/components/layout/floating-lights";
import { AskAssistant } from "@/components/assistant/ask-assistant";
import { RegisterServiceWorker } from "@/components/pwa/register-service-worker";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const vazirmatn = Vazirmatn({ subsets: ["arabic"], variable: "--font-vazirmatn", display: "swap" });

const title = "Round Dashboard - Web3 Round Window Control Center";
const description =
  "Manage registration, top-ups, statistics, referrals and account actions for the round-window smart contract, with live on-chain data and a built-in BNB Chain swap.";

export const metadata: Metadata = {
  title,
  description,
  openGraph: {
    title,
    description,
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
  },
  robots: { index: true, follow: true },
  // Installable "app" shell for NodeShield VPN (see public/manifest.webmanifest)
  // - opens straight to /products/vpn when launched from a home-screen icon.
  // This doesn't grant real system-level VPN tunneling (only a native app
  // could do that) - it makes buying/managing configs feel like an app; the
  // actual tunnel still runs through the WireGuard/V2Ray client the buyer
  // already has, same as every other config-based VPN reseller.
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [{ url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  appleWebApp: {
    capable: true,
    title: "NodeShield",
    statusBarStyle: "black-translucent",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#000000" },
  ],
};

// Mirrors middleware.ts's own check - kept in sync manually since a root
// layout can't read the request pathname/env in a way middleware can share.
// While true, middleware.ts rewrites every route to /maintenance, so the
// normal Navbar/Sidebar chrome (which only links to now-unreachable pages)
// is skipped in favor of just rendering that page directly.
const MAINTENANCE_MODE = process.env.MAINTENANCE_MODE === "true";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${inter.variable} ${vazirmatn.variable} font-sans antialiased`}>
        {/* A failing optional wallet service must never cover the rendered page.
            Retry a missing bundle once per tab, only during initial startup. */}
        <Script id="scn-startup" strategy="beforeInteractive">
          {`
            (function () {
              function recover(event) {
                try {
                  if (document.documentElement.hasAttribute('data-scn-ready')) return;
                  var err = event.error || event.reason || event;
                  var detail = [err.name, err.message, typeof err === 'string' ? err : ''].join(' ');
                  if (!/chunkloaderror|loading chunk [a-z0-9._-]+ failed/i.test(detail)) return;
                  var key = 'round-dashboard:chunk-reload-attempted';
                  if (sessionStorage.getItem(key)) return;
                  sessionStorage.setItem(key, '1');
                  location.reload();
                } catch { /* Continue with the server-rendered page. */ }
              }
              window.addEventListener('error', recover);
              window.addEventListener('unhandledrejection', recover);
            })();
          `}
        </Script>
        {!MAINTENANCE_MODE && (
          <aside className="scn-startup-help" role="status">
            <span>Still loading? <a href="/user">Open my dashboard</a></span>
            <span lang="fa" dir="rtl">اگر صفحه کامل باز نشد، <a href="/user">داشبورد من را دوباره باز کنید</a>.</span>
          </aside>
        )}
        <RegisterServiceWorker />
        <Providers>
          <FloatingLights />
          <AppShell maintenanceMode={MAINTENANCE_MODE}>{children}</AppShell>
          {!MAINTENANCE_MODE && <AskAssistant />}
        </Providers>
      </body>
    </html>
  );
}
