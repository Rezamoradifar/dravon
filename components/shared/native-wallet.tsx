"use client";

import * as React from "react";
import { useAccount, useConnect, useDisconnect } from "wagmi";
import { Wallet } from "lucide-react";
import { toast } from "sonner";
import { useTranslation } from "@/contexts/language-context";
import { hasBrowserWallet } from "@/lib/wallet-browser";
import { Button } from "@/components/ui/button";

export const WalletMode = React.createContext<"pending" | "native" | "standard">("pending");

export function WalletEntry({ children }: { children: React.ReactNode }) {
  // The same placeholder is rendered on the server and during hydration.
  const mode = React.useContext(WalletMode);
  const { locale } = useTranslation();
  if (mode === "pending") {
    return <Button type="button" size="sm" disabled aria-busy="true">
      {locale === "fa" ? "اتصال کیف پول" : "Connect Wallet"}
    </Button>;
  }
  return mode === "native" ? <NativeWallet /> : <>{children}</>;
}

function NativeWallet() {
  const { locale } = useTranslation();
  const fa = locale === "fa";
  const { address, isConnected, isReconnecting } = useAccount();
  const { connectors, connectAsync, isPending } = useConnect();
  const { disconnect, isPending: leaving } = useDisconnect();
  const busy = isPending || isReconnecting || leaving;
  const connect = async () => {
    // The WebView can inject its provider well after the first page render.
    const connector = connectors.find(item => item.id === "injected");
    if (!connector || !hasBrowserWallet()) {
      toast.error(fa ? "مرورگر کیف پول را با شبکه BNB Smart Chain باز کنید و دوباره تلاش کنید."
        : "Open this page in the wallet browser on BNB Smart Chain and retry.");
      return;
    }
    try {
      await connectAsync({ connector });
    } catch {
      toast.error(fa ? "اتصال انجام نشد. درخواست کیف پول را بررسی کنید."
        : "Wallet not connected. Check the request in your wallet.");
    }
  };

  const connected = isConnected && address;
  const label = connected ? (fa ? "قطع اتصال" : "Disconnect") : (fa ? "اتصال کیف پول" : "Connect Wallet");
  return (
    <Button type="button" size="sm" className="gap-2" aria-label={label} disabled={busy}
      onClick={() => { if (connected) disconnect(); else void connect(); }}>
      <Wallet size={16} aria-hidden="true" />
      {busy ? (fa ? "در انتظار…" : "Waiting…") : label}
    </Button>
  );
}
