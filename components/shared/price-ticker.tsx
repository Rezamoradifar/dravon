"use client";

import { AreaChart, Area, ResponsiveContainer } from "recharts";
import { ArrowDownRight, ArrowUpRight, Fuel, Activity, AlertTriangle } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { AnimatedNumber } from "@/components/shared/animated-number";
import { useNativePrice } from "@/hooks/useNativePrice";
import { useNetworkStatus } from "@/hooks/useNetworkStatus";
import { trend24h } from "@/lib/growth";
import { cn } from "@/lib/utils";
import { useTranslation } from "@/contexts/language-context";

export function PriceTicker() {
  const { symbol, price, change24h, sparkline, source, isLoading, hasError } = useNativePrice();
  const { gasPriceGwei, isHealthy, blockNumber, hasConnectionError } = useNetworkStatus();
  const { t } = useTranslation();

  const trend = trend24h(change24h);
  const isUp = trend === "up";
  const isDown = trend === "down";
  const stroke = isUp ? "var(--scn-up)" : isDown ? "hsl(var(--destructive))" : "var(--scn-sub)";
  const sparklineData = sparkline?.map((p, i) => ({ i, p })) ?? [];

  return (
    <Card className="card-glow overflow-hidden">
      <CardContent className="flex flex-wrap items-center gap-6 p-5">
        <div className="min-w-[140px]">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            {symbol} {t("priceTicker.priceSuffix")}
          </p>
          {hasError ? (
            <p className="mt-1.5 flex items-center gap-1.5 text-sm text-destructive">
              <AlertTriangle className="h-3.5 w-3.5" />
              {t("priceTicker.unavailable")}
            </p>
          ) : isLoading || price === undefined ? (
            <Skeleton className="mt-2 h-7 w-24" />
          ) : (
            <div className="mt-1 flex items-center gap-2">
              <span className="scn-number text-xl font-semibold" dir="ltr" data-up={isUp}>
                <AnimatedNumber value={price} decimals={2} prefix="$" />
              </span>
              {trend && change24h !== undefined && (
                <Badge dir="ltr" variant={isDown ? "destructive" : "secondary"} data-up={isUp} className="scn-market gap-1">
                  {isUp ? <ArrowUpRight className="h-3 w-3" /> : isDown ? <ArrowDownRight className="h-3 w-3" /> : null}
                  {Math.abs(change24h).toFixed(2)}%
                </Badge>
              )}
            </div>
          )}
          {source && (
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              {source === "coingecko" ? t("priceTicker.viaCoinGecko") : t("priceTicker.viaOracle")}
            </p>
          )}
        </div>

        {sparklineData.length > 2 && (
          <div className="h-12 w-32 shrink-0">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={sparklineData}>
                <defs>
                  <linearGradient id="sparklineFill" x1="0" y1="0" x2="0" y2="1">
                    <stop
                      offset="0%"
                      stopColor={stroke}
                      stopOpacity={0.4}
                    />
                    <stop
                      offset="100%"
                      stopColor={stroke}
                      stopOpacity={0}
                    />
                  </linearGradient>
                </defs>
                <Area
                  type="monotone"
                  dataKey="p"
                  stroke={stroke}
                  fill="url(#sparklineFill)"
                  strokeWidth={1.5}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}

        <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <Fuel className="h-4 w-4" />
          {gasPriceGwei !== undefined ? `${gasPriceGwei.toFixed(1)} Gwei` : <Skeleton className="h-4 w-16" />}
        </div>

        <div className="scn-block ml-auto flex items-center gap-1.5 text-sm">
          <span
            className={cn(
              "h-2 w-2 rounded-full",
              hasConnectionError
                ? "bg-destructive"
                : isHealthy === undefined
                  ? "bg-muted-foreground animate-pulse"
                  : isHealthy
                    ? "bg-success"
                    : "bg-destructive",
            )}
          />
          <Activity className="h-4 w-4 text-muted-foreground" />
          <span className={cn("text-muted-foreground", hasConnectionError && "text-destructive")}>
            {hasConnectionError
              ? t("priceTicker.connectionFailed")
              : blockNumber !== undefined
                ? `Block #${blockNumber.toString()}`
                : t("common.connecting")}
          </span>
        </div>
      </CardContent>
    </Card>
  );
}
