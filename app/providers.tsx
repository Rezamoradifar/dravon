"use client";

import * as React from "react";
import "@rainbow-me/rainbowkit/styles.css";
import { RainbowKitProvider, darkTheme, lightTheme } from "@rainbow-me/rainbowkit";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { WagmiProvider } from "wagmi";
import { ThemeProvider, useTheme } from "next-themes";

import { wagmiConfig } from "@/lib/wagmi";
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

/**
 * next-themes only knows the real resolvedTheme after mount (it can't know the
 * user's stored/system preference during SSR or the first client render), so
 * reading it here immediately - before mount - made RainbowKitProvider pick a
 * different theme (and emit a different <style> block) on the server vs. the
 * client's very first paint. That's a hydration mismatch (React error #418) -
 * some browsers silently recover from it, others (several wallet in-app
 * browsers, confirmed) hard-crash. Default to the dark theme (matching
 * ThemeProvider's defaultTheme="dark") until mounted, then switch to the real
 * resolved theme - identical on server and first client render either way.
 */
const noThemeSubscription = () => () => undefined;

function RainbowKitWithTheme({ children }: { children: React.ReactNode }) {
  const { resolvedTheme } = useTheme();
  const mounted = React.useSyncExternalStore(noThemeSubscription, () => true, () => false);

  const isDark = !mounted || resolvedTheme === "dark";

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
      {children}
    </RainbowKitProvider>
  );
}

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = React.useState(() => new QueryClient());

  // Lets the pre-hydration crash-diagnostic script (app/layout.tsx) tell a
  // wallet in-app browser hard-crashing before React ever mounts apart from
  // an ordinary post-hydration async error (a WalletConnect relay hiccup, a
  // flaky RPC call) - only the former means the page is actually broken.
  React.useEffect(() => {
    (window as typeof window & { __appHydrated?: boolean }).__appHydrated = true;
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
