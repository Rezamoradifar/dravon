"use client";

import { Users2, Coins, Target } from "lucide-react";
import { formatUnits, type Address } from "viem";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { useWeeklyWindowInfo } from "@/hooks/useWeeklyWindowInfo";
import { useWeekProgress } from "@/hooks/useWeekProgress";
import { useTranslation } from "@/contexts/language-context";

import { weeklyProgressPercent } from "@/lib/weekly-progress";

function fmtUsd(value: bigint | undefined, decimals = 0): string {
  if (value === undefined) return "-";
  return `$${Number(formatUnits(value, 18)).toLocaleString(undefined, {
    maximumFractionDigits: decimals,
  })}`;
}

export function WeeklyWindowCard({ address }: { address?: Address } = {}) {
  const { t } = useTranslation();
  const { week, user, matchUsd, isLoading } = useWeeklyWindowInfo(address);
  const { progress, cap } = useWeekProgress(address, week?.week);

  if (isLoading && !week) {
    return (
      <Card className="card-glow animate-pulse">
        <CardHeader>
          <div className="h-4 w-40 rounded bg-muted" />
        </CardHeader>
        <CardContent>
          <div className="h-20 rounded bg-muted" />
        </CardContent>
      </Card>
    );
  }

  if (!week) return null;

  const progressPct = weeklyProgressPercent(progress?.matchedUsd ?? 0, user?.raw ?? 0n, cap, matchUsd);

  return (
    <Card className="card-glow relative overflow-hidden">
      <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-primary/10 blur-3xl" />
      <CardHeader className="relative flex flex-row items-center justify-between gap-4 space-y-0">
        <div>
          <CardTitle className="text-base">{t("weeklyWindow.title")}</CardTitle>
          <CardDescription>
            {t("weeklyWindow.weekLabel", { week: week.week.toString() })}
          </CardDescription>
        </div>
        <Badge variant={week.finished ? "secondary" : week.ended ? "success" : "default"}>
          {week.finished
            ? t("weeklyWindow.statusFinished")
            : week.ended
              ? t("weeklyWindow.statusSettling")
              : t("weeklyWindow.statusRunning")}
        </Badge>
      </CardHeader>
      <CardContent className="relative space-y-5">
        <div className="grid grid-cols-3 gap-3 text-center">
          <div>
            <Coins className="mx-auto mb-1 h-4 w-4 text-primary" />
            <div className="text-lg font-bold">{fmtUsd(week.pool)}</div>
            <div className="text-[11px] text-muted-foreground">{t("weeklyWindow.pool")}</div>
          </div>
          <div>
            <Target className="mx-auto mb-1 h-4 w-4 text-primary" />
            <div className="text-lg font-bold">{week.points.toString()}</div>
            <div className="text-[11px] text-muted-foreground">{t("weeklyWindow.points")}</div>
          </div>
          <div>
            <Users2 className="mx-auto mb-1 h-4 w-4 text-primary" />
            <div className="text-lg font-bold">{week.earners.toString()}</div>
            <div className="text-[11px] text-muted-foreground">{t("weeklyWindow.earners")}</div>
          </div>
        </div>

        {user && (
          <div className="space-y-2 border-t border-border/60 pt-4">
            {progress && (
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">{t("weeklyWindow.yourLegs")}</span>
                <span className="font-medium text-foreground">
                  {t("weeklyWindow.legsValue", {
                    left: Math.round(progress.leftUsd).toLocaleString("en-US"),
                    right: Math.round(progress.rightUsd).toLocaleString("en-US"),
                  })}
                </span>
              </div>
            )}
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>{t("weeklyWindow.yourProgress")}</span>
              <span className="font-medium text-foreground">
                {t("weeklyWindow.rawPoints", {
                    count: user.raw.toString(),
                    cap: cap === undefined ? "—" : String(cap),
                  })}
              </span>
            </div>
            {cap === 0
                ? <p className="text-xs text-muted-foreground">{t("weeklyWindow.debtPaused")}</p>
                : <Progress value={progressPct} />}
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">
                {t("weeklyWindow.credited", { credited: user.credited.toString() })}
              </span>
              <span className="font-semibold">{fmtUsd(user.owed, 2)}</span>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
