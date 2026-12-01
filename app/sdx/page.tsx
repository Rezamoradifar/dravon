"use client";

import { useState } from "react";
import { toast } from "sonner";
import { formatUnits, isAddressEqual, parseUnits } from "viem";
import { useAccount, useReadContract, useReadContracts, useWalletClient } from "wagmi";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AddressPill } from "@/components/shared/address-pill";
import { NetworkBanner } from "@/components/shared/network-banner";
import { PageHeader } from "@/components/shared/page-header";
import { WalletConnectControl } from "@/components/shared/wallet-connect-control";
import { TxProgress } from "@/components/shared/tx-progress";
import { CHAIN_ID, SDX_ADDRESS } from "@/contracts/addresses";
import { roundWindowAbi } from "@/contracts/roundWindowAbi";
import { sdxAbi } from "@/contracts/sdxAbi";
import { useTranslation } from "@/contexts/language-context";
import { useContractWrite } from "@/hooks/useContractWrite";
import { useLatestRoundWindow } from "@/hooks/useLatestRoundWindow";
import { SYNDX_SITE_URL } from "@/lib/syndx";
import { parseContractError } from "@/lib/errors";

const decimals = 18;

function display(value: bigint | undefined) {
  return value === undefined ? "—" : formatUnits(value, decimals);
}

export default function SdxPage() {
  const { t } = useTranslation();
  const { address, chainId } = useAccount();
  const { address: windowAddress, isError: isWindowError } = useLatestRoundWindow();
  const { data: wallet } = useWalletClient({ chainId: CHAIN_ID });
  const [amount, setAmount] = useState("");

  const tokenQuery = useReadContract({
    address: windowAddress,
    chainId: CHAIN_ID,
    abi: roundWindowAbi,
    functionName: "sdx",
    query: { enabled: Boolean(windowAddress), refetchInterval: 15_000 },
  });
  const token = tokenQuery.data && isAddressEqual(tokenQuery.data, SDX_ADDRESS) ? tokenQuery.data : undefined;
  const contract = { address: token, abi: sdxAbi, chainId: CHAIN_ID } as const;

  const stats = useReadContracts({
    contracts: [
      { ...contract, functionName: "price" },
      { ...contract, functionName: "reserve" },
      { ...contract, functionName: "totalSupply" },
    ],
    query: { enabled: Boolean(token), refetchInterval: 15_000 },
  });
  const balance = useReadContract({
    ...contract,
    functionName: "balanceOf",
    args: address ? [address] : undefined,
    query: { enabled: Boolean(token && address), refetchInterval: 15_000 },
  });
  const entered = /^(?:\d+(?:\.\d{0,18})?|\.\d{1,18})$/.test(amount) ? parseUnits(amount, decimals) : undefined;
  const valid = entered !== undefined && entered > 0n && balance.data !== undefined && entered <= balance.data;
  const worth = useReadContract({
    ...contract,
    functionName: "previewBurn",
    args: balance.data !== undefined ? [balance.data] : undefined,
    query: { enabled: Boolean(token) && balance.data !== undefined, refetchInterval: 15_000 },
  });
  const preview = useReadContract({
    ...contract,
    functionName: "previewBurn",
    args: valid ? [entered] : undefined,
    query: { enabled: Boolean(token && valid), refetchInterval: 15_000 },
  });
  const transaction = useContractWrite("burn");
  const isPending = transaction.isSigning || transaction.isConfirming;

  async function addToWallet() {
    if (!token || !wallet) return;
    try {
      await wallet.watchAsset({ type: "ERC20", options: { address: token, symbol: "SDX", decimals } });
    } catch (error) {
      toast.error(t("sdx.walletError"), { description: parseContractError(error) });
    }
  }

  return (
    <div>
      <PageHeader
        title={t("sdx.title")}
        description={t("sdx.description")}
        actions={
          <Button asChild variant="outline">
            <a href={SYNDX_SITE_URL}>{t("sdx.website")}</a>
          </Button>
        }
      />
      <NetworkBanner />
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="card-glow">
          <CardHeader>
            <CardTitle>{t("sdx.reserveTitle")}</CardTitle>
            <CardDescription>{token && <AddressPill address={token} chainId={CHAIN_ID} chars={6} />}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {(isWindowError || tokenQuery.isError || (tokenQuery.data && !token) || stats.isError) && (
              <p role="status" className="text-sm text-destructive">{t("sdx.loadError")}</p>
            )}
            <dl className="space-y-3">
              {([
                ["price", stats.data?.[0]?.result, "USDT"],
                ["reserve", stats.data?.[1]?.result, "USDT"],
                ["supply", stats.data?.[2]?.result, "SDX"],
              ] as const).map(([label, value, unit]) => (
                <div key={label} className="rounded-lg border p-3">
                  <dt className="text-sm text-muted-foreground">{t(`sdx.${label}`)}</dt>
                  <dd dir="ltr" className="break-all font-mono">{display(value)} {unit}</dd>
                </div>
              ))}
            </dl>
          </CardContent>
        </Card>
        <Card className="card-glow">
          <CardHeader>
            <CardTitle>{t("sdx.redeem")}</CardTitle>
            <CardDescription>{t("sdx.redeemDescription")}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {!address ? <WalletConnectControl /> : (
              <>
                <dl className="grid grid-cols-2 gap-3">
                  <div>
                    <dt className="text-sm text-muted-foreground">{t("sdx.balance")}</dt>
                    <dd dir="ltr" className="break-all font-mono text-sm">{display(balance.data)} SDX</dd>
                  </div>
                  <div>
                    <dt className="text-sm text-muted-foreground">{t("sdx.worth")}</dt>
                    <dd dir="ltr" className="break-all font-mono text-sm">{display(worth.data)} USDT</dd>
                  </div>
                </dl>
                <form className="space-y-3" onSubmit={async (event) => {
                  event.preventDefault();
                  if (!valid || !preview.data || isPending || chainId !== CHAIN_ID) return;
                  try {
                    const hash = await transaction.execute([entered]);
                    if (hash) {
                      setAmount("");
                      await Promise.all([stats.refetch(), balance.refetch(), worth.refetch()]);
                    }
                  } catch {
                    // The transaction hook reports the error.
                  }
                }}>
                  <Label htmlFor="sdx-amount">{t("sdx.amount")}</Label>
                  <div className="flex gap-2">
                    <Input id="sdx-amount" dir="ltr" value={amount} inputMode="decimal" disabled={isPending}
                      onChange={(event) => setAmount(event.target.value)} />
                    <Button type="button" variant="outline" disabled={!balance.data || isPending}
                      onClick={() => setAmount(display(balance.data))}>{t("sdx.max")}</Button>
                  </div>
                  <p aria-live="polite" className="text-sm text-muted-foreground">
                    {t("sdx.youReceive")} <span dir="ltr" className="break-all font-mono">{display(preview.data)} USDT</span>
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <Button type="submit" disabled={!valid || !preview.data || isPending || chainId !== CHAIN_ID}>
                      {isPending ? t("common2.processing") : t("sdx.redeem")}
                    </Button>
                    <Button type="button" variant="outline" disabled={!token || !wallet || chainId !== CHAIN_ID} onClick={addToWallet}>
                      {t("sdx.addToWallet")}
                    </Button>
                  </div>
                  <TxProgress {...transaction} />
                </form>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
