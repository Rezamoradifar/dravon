"use client";

import { rise } from "@/lib/growth";
import { Cell, BarChart, Bar, ResponsiveContainer, XAxis, YAxis, CartesianGrid, Tooltip } from "recharts";
import type { Address } from "viem";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useUserRoundInfo } from "@/hooks/useUserRoundInfo";
import { useTranslation } from "@/contexts/language-context";

export function ReferralGrowthChart({ address }: { address?: Address }) {
  const { info, isLoading } = useUserRoundInfo(address, 0, 7);
  const { t } = useTranslation();

  const data = info?.points.map((p, i) => ({ round: `R${i + 1}`, points: Number(p) })) ?? [];

  return (
    <Card className="card-glow">
      <CardHeader>
        <CardTitle className="text-base">{t("referralGrowth.title")}</CardTitle>
        <CardDescription>{t("referralGrowth.description")}</CardDescription>
      </CardHeader>
      <CardContent className="h-56">
        {!address ? (
          <p className="text-sm text-muted-foreground">{t("referralGrowth.connectOrSearch")}</p>
        ) : isLoading ? (
          <Skeleton className="h-full w-full" />
        ) : data.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("referralGrowth.noData")}</p>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data}>
              <defs>
                <linearGradient id="referralPointsFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--scn-chart-1, #aaaaaa)" stopOpacity={1} />
                  <stop offset="100%" stopColor="var(--scn-chart-1, #aaaaaa)" stopOpacity={0.4} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
              <XAxis dataKey="round" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip
                contentStyle={{
                  background: "hsl(var(--card))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: 8,
                  fontSize: 12,
                }}
              />
              <Bar dataKey="points" fill="url(#referralPointsFill)" radius={[4, 4, 0, 0]}>
                {data.map((row, i) => <Cell key={row.round} fill={rise(row.points, data[i - 1]?.points) ? "var(--scn-up)" : "url(#referralPointsFill)"} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  );
}
