"use client";

import type { Address } from "viem";
import { Gem, Wallet2, Layers, Users, ArrowUpRight, GitMerge, Sparkles, ShieldCheck } from "lucide-react";

import { StatCard } from "@/components/shared/stat-card";
import { StatGridSkeleton } from "@/components/shared/stat-grid-skeleton";
import { useUserRoundInfo } from "@/hooks/useUserRoundInfo";
import { useRoundComparison } from "@/hooks/useRoundComparison";
import { rise } from "@/lib/growth";
import { useUserBulkInfo } from "@/hooks/useUserBulkInfo";
import { formatContractNumericString } from "@/lib/format";
import { useTranslation } from "@/contexts/language-context";

function roundValue(value: string) {
  const match = /^(.*?)( \/ .*|, Total: .*)$/.exec(value);
  if (!match) return formatContractNumericString(value);
  return <bdi dir="ltr">{match[1]}<span className="scn-stat-rest">{match[2]}</span></bdi>;
}

export function UserDashboardCards({ address }: { address?: Address }) {
  const { info, isLoading, isError } = useUserBulkInfo(address);
  const { t } = useTranslation();
  const { comparable } = useRoundComparison();
  const history = useUserRoundInfo(comparable ? address : undefined, 1, 1);

  if (!address) {
    return <p className="text-sm text-muted-foreground">{t("userPage.connectOrSearch")}</p>;
  }

  if (isLoading) return <StatGridSkeleton count={8} />;

  if (isError || !info) {
    return <p className="text-sm text-destructive">{t("userPage.loadFailed")}</p>;
  }

  // Only compare the current round part of a compound value to its counterpart.
  const before = comparable && !history.isError ? history.info : undefined;
  const points = info.roundPoints.split("/")[0].trim();
  const direct = /^Round: (\$[\d.]+),/.exec(info.dirEarned)?.[1];
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <StatCard index={0} label={t("userPage.roundPoints")} icon={Gem} gain={rise(points, before?.points[0])} value={roundValue(info.roundPoints)} />
      <StatCard index={1} label={t("userPage.unmatchedVolume")} icon={Wallet2} value={formatContractNumericString(info.unmatchedVolume)} />
      <StatCard index={2} label={t("userPage.worth")} icon={Layers} value={formatContractNumericString(info.worth)} />
      <StatCard index={3} label={t("userPage.users")} icon={Users} value={formatContractNumericString(info.users)} />
      <StatCard index={4} label={t("userPage.directEarned")} hint={t("userPage.directSplit")} icon={ArrowUpRight} gain={rise(direct, before?.dirEarn[0], true)} value={roundValue(info.dirEarned)} />
      <StatCard index={5} label={t("userPage.binaryEarned")} icon={GitMerge} value={formatContractNumericString(info.binaryEarned)} />
      <StatCard index={6} label={t("userPage.earnable")} icon={Sparkles} value={formatContractNumericString(info.earnable)} />
      <StatCard index={7} label={t("userPage.insuranceStatus")} icon={ShieldCheck} value={info.insuranceStatus} />
    </div>
  );
}
