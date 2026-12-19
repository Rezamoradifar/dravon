"use client";

import * as React from "react";
import {
  ResponsiveContainer,
  Cell,
  BarChart,
  Bar,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";

import { GrowthDot } from "@/components/shared/growth-dot";
import { metric, rise } from "@/lib/growth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { UserRoundInfo } from "@/types/contract";
import { useTranslation } from "@/contexts/language-context";

const AXIS_STYLE = { fontSize: 12 };
const TOOLTIP_STYLE = {
  background: "hsl(var(--card))",
  border: "1px solid hsl(var(--border))",
  borderRadius: 8,
  fontSize: 12,
};

function buildRows(info: UserRoundInfo) {
  return info.points.map((point, i) => ({
    round: `R${i + 1}`,
    points: Number(point),
    directIncome: metric(info.dirEarn[i]),
    binaryIncome: metric(info.binaryEarn[i]),
    directFlash: metric(info.dirFlash[i]),
    binaryFlash: metric(info.binaryFlash[i]),
  }));
}

export function RoundHistoryCharts({ info }: { info: UserRoundInfo }) {
  const rows = React.useMemo(() => buildRows(info), [info]);
  const { t } = useTranslation();

  if (rows.length === 0) {
    return <p className="text-sm text-muted-foreground">{t("historyPage.noData")}</p>;
  }

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <Card className="card-glow">
        <CardHeader>
          <CardTitle className="text-base">{t("historyPage.points")}</CardTitle>
        </CardHeader>
        <CardContent className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={rows}>
              <defs>
                <linearGradient id="pointsFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--scn-chart-1, #aaaaaa)" stopOpacity={1} />
                  <stop offset="100%" stopColor="var(--scn-chart-1, #aaaaaa)" stopOpacity={0.4} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
              <XAxis dataKey="round" tick={AXIS_STYLE} />
              <YAxis tick={AXIS_STYLE} />
              <Tooltip contentStyle={TOOLTIP_STYLE} />
              <Bar dataKey="points" fill="url(#pointsFill)" radius={[4, 4, 0, 0]}>
                {rows.map((row, i) => <Cell key={row.round} fill={rise(row.points, rows[i - 1]?.points) ? "var(--scn-up)" : "url(#pointsFill)"} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Card className="card-glow">
        <CardHeader>
          <CardTitle className="text-base">{t("historyPage.directIncome")}</CardTitle>
        </CardHeader>
        <CardContent className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={rows}>
              <defs>
                <linearGradient id="directIncomeFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--scn-chart-3, #249370)" stopOpacity={0.4} />
                  <stop offset="100%" stopColor="var(--scn-chart-3, #249370)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
              <XAxis dataKey="round" tick={AXIS_STYLE} />
              <YAxis tick={AXIS_STYLE} />
              <Tooltip contentStyle={TOOLTIP_STYLE} />
              <Area
                type="monotone"
                dataKey="directIncome"
                dot={<GrowthDot rows={rows} field="directIncome" />}
                stroke="var(--scn-chart-3, #249370)"
                fill="url(#directIncomeFill)"
                strokeWidth={2}
              />
            </AreaChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Card className="card-glow">
        <CardHeader>
          <CardTitle className="text-base">{t("historyPage.binaryIncome")}</CardTitle>
        </CardHeader>
        <CardContent className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={rows}>
              <defs>
                <linearGradient id="binaryIncomeFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--scn-chart-2, #82828a)" stopOpacity={0.4} />
                  <stop offset="100%" stopColor="var(--scn-chart-2, #82828a)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
              <XAxis dataKey="round" tick={AXIS_STYLE} />
              <YAxis tick={AXIS_STYLE} />
              <Tooltip contentStyle={TOOLTIP_STYLE} />
              <Area
                type="monotone"
                dataKey="binaryIncome"
                dot={<GrowthDot rows={rows} field="binaryIncome" />}
                stroke="var(--scn-chart-2, #82828a)"
                fill="url(#binaryIncomeFill)"
                strokeWidth={2}
              />
            </AreaChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Card className="card-glow">
        <CardHeader>
          <CardTitle className="text-base">{t("historyPage.flashIncome")}</CardTitle>
        </CardHeader>
        <CardContent className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={rows}>
              <defs>
                <linearGradient id="directFlashFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--scn-chart-1, #aaaaaa)" stopOpacity={0.4} />
                  <stop offset="100%" stopColor="var(--scn-chart-1, #aaaaaa)" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="binaryFlashFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--scn-chart-4, #ce545d)" stopOpacity={0.4} />
                  <stop offset="100%" stopColor="var(--scn-chart-4, #ce545d)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
              <XAxis dataKey="round" tick={AXIS_STYLE} />
              <YAxis tick={AXIS_STYLE} />
              <Tooltip contentStyle={TOOLTIP_STYLE} />
              <Legend />
              <Area
                type="monotone"
                dataKey="directFlash"
                name={t("historyPage.directFlash")}
                stroke="var(--scn-chart-1, #aaaaaa)"
                fill="url(#directFlashFill)"
                strokeWidth={2}
              />
              <Area
                type="monotone"
                dataKey="binaryFlash"
                name={t("historyPage.binaryFlash")}
                stroke="var(--scn-chart-4, #ce545d)"
                fill="url(#binaryFlashFill)"
                strokeWidth={2}
              />
            </AreaChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
}
