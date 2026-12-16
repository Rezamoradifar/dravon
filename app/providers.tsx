"use client";

import * as React from "react";
import "@rainbow-me/rainbowkit/styles.css";
import { RainbowKitProvider, darkTheme, lightTheme } from "@rainbow-me/rainbowkit";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { WagmiProvider } from "wagmi";
import { ThemeProvider, useTheme } from "next-themes";

import { WalletMode } from "@/components/shared/native-wallet";
import { browserWalletOnly, wagmiConfig } from "@/lib/wagmi";
import { Toaster } from "@/components/ui/sonner";
import { WalletViewProvider } from "@/context/wallet-view-context";
import { LanguageProvider } from "@/contexts/language-context";
import { NotificationWatchers } from "@/components/shared/notification-watchers";
import { identiconDataUri } from "@/lib/identicon";

// Same deterministic per-address identicon used everywhere else in the app
// (AddressAvatar) - RainbowKit renders this for the connected account instead
// of its own default avatar, so the navbar and the rest of the app agree on
// "what this wallet looks like".
function CustomAvatar({ address, size }: { address: string; ensImage?: string | null; size: number }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={identiconDataUri(address, size)} width={size} height={size} alt="" style={{ borderRadius: 999 }} />;
}

// Render the same public content through hydration even in restricted WebViews.
const noThemeSubscription = () => () => undefined;

function RainbowKitWithTheme({ children }: { children: React.ReactNode }) {
  const { resolvedTheme } = useTheme();
  const mounted = React.useSyncExternalStore(noThemeSubscription, () => true, () => false);

  // Do not initialize the QR modal, persistence or wallet discovery in a
  // wallet WebView. Keep the public view usable before a wallet is available.
  if (!mounted || browserWalletOnly) {
    return <WalletMode.Provider value={mounted ? "native" : "pending"}>{children}</WalletMode.Provider>;
  }
  const isDark = resolvedTheme === "dark";

  return (
    <RainbowKitProvider
      theme={
        isDark
          ? darkTheme({ accentColor: "#f5f5f5", accentColorForeground: "#080808", borderRadius: "medium" })
          : lightTheme({ accentColor: "#111111", accentColorForeground: "#ffffff", borderRadius: "medium" })
      }
      avatar={CustomAvatar}
      modalSize="compact"
    >
      <WalletMode.Provider value="standard">{children}</WalletMode.Provider>
    </RainbowKitProvider>
  );
}

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = React.useState(() => new QueryClient());

  React.useEffect(() => {
    document.documentElement.setAttribute("data-scn-ready", "true");
  }, []);

  return (
    <LanguageProvider>
      <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false} storageKey="scn-black-v2" disableTransitionOnChange>
        <WagmiProvider config={wagmiConfig}>
          <QueryClientProvider client={queryClient}>
            <RainbowKitWithTheme>
              <WalletViewProvider>
                <NotificationWatchers />
                {children}
                <Toaster position="top-right" richColors closeButton />
              </WalletViewProvider>
            </RainbowKitWithTheme>
          </QueryClientProvider>
        </WagmiProvider>
      </ThemeProvider>
    </LanguageProvider>
  );
}
