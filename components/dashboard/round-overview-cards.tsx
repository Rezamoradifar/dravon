"use client";

import { Users, Gem, Coins, TrendingUp, Landmark, Zap, Layers, ShieldCheck } from "lucide-react";

import { StatCard } from "@/components/shared/stat-card";
import { StatGridSkeleton } from "@/components/shared/stat-grid-skeleton";
import { AddressPill } from "@/components/shared/address-pill";
import { useRoundComparison } from "@/hooks/useRoundComparison";
import { metric } from "@/lib/growth";
import { useTranslation } from "@/contexts/language-context";

function amount(value: string) {
  const dollars = metric(value);
  if (dollars === undefined) return "—";
  const decimals = Math.min(3, value.split(".")[1]?.length ?? 0);
  return "$" + dollars.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: 3 });
}

export function RoundOverviewCards({ roundsAgo = 0 }: { roundsAgo?: number }) {
  const { info, isLoading, isError, gains } = useRoundComparison(roundsAgo);
  const { t } = useTranslation();

  if (isLoading) return <StatGridSkeleton count={8} />;
  if (isError || !info) return <p className="text-sm text-destructive">{t("roundOverview.loadError")}</p>;

  // stage_ comes from this round's own getMainBulkInfo, so it labels the round
  // being viewed (roundsAgo) correctly even when it differs from today's live
  // factory.stage() - a stage never changes mid-round.
  const stage = info.stage >= 1 && info.stage <= 4 ? info.stage : 4;

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <StatCard
        index={0}
        label={t("roundOverview.roundWindow")}
        icon={Layers}
        value={<AddressPill address={info.roundWindow} />}
        hint={t("roundOverview.roundWindowHint")}
      />
      <StatCard index={1} label={t("roundOverview.users")} icon={Users} gain={gains.users} value={info.userCount.toLocaleString("en-US")} />
      <StatCard index={2} label={t("roundOverview.roundPoints")} icon={Gem} gain={gains.points} value={info.roundPoints.toLocaleString("en-US")} />
      <StatCard
        index={3}
        label={t("roundOverview.pointValue")}
        icon={Coins} gain={gains.unit}
        value={amount(info.pointValue)}
      />
      <StatCard
        index={4}
        label={t("roundOverview.roundEnteredUSD")}
        icon={TrendingUp} gain={gains.volume}
        value={amount(info.roundEnteredUSD)}
      />
      <StatCard
        index={5}
        label={t("roundOverview.totalEnteredUSD")}
        icon={Landmark} gain={gains.total}
        value={amount(info.allEnteredUSD)}
      />
      <StatCard
        index={6}
        label={t("roundOverview.nextBinaryPay")}
        icon={Zap}
        value={info.nextBinaryPay || "—"}
      />
      <StatCard
        index={7}
        label={t("roundOverview.stageLabel")}
        icon={ShieldCheck}
        value={t("roundOverview.stage", { stage: String(stage), label: t(`stageIndicator.stage${stage}.label`) })}
        hint={t("roundOverview.stageHint")}
      />
    </div>
  );
}
