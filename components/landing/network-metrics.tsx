"use client";

import { useRoundComparison } from "@/hooks/useRoundComparison";
import { useTranslation } from "@/contexts/language-context";
import { GrowthMark } from "@/components/shared/growth-mark";
import { metric } from "@/lib/growth";

export function NetworkMetrics() {
  const { info, gains } = useRoundComparison();
  const { locale } = useTranslation();
  const fa = locale === "fa";
  const total = metric(info?.allEnteredUSD);
  const items = [
    [fa ? "اعضای شبکه" : "Members", info?.userCount.toLocaleString("en-US"), gains.users],
    [fa ? "حجم کل" : "Total volume", total === undefined ? undefined : "$" + total.toLocaleString("en-US"), gains.total],
    [fa ? "امتیازهای دور" : "Round points", info?.roundPoints.toLocaleString("en-US"), gains.points],
  ] as const;
  return (
    <dl className="n-metrics n-wrap" aria-label={fa ? "آمار شبکه" : "Network statistics"}>
      {items.map(([label, value, gain]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd className="scn-number" data-up={!!gain}><bdi dir="ltr">{value ?? "—"}</bdi><GrowthMark gain={gain} compact /></dd>
        </div>
      ))}
    </dl>
  );
}
