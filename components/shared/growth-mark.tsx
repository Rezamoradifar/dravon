"use client";

import { ArrowUpRight } from "lucide-react";
import { useTranslation } from "@/contexts/language-context";
import type { Rise } from "@/lib/growth";

export function GrowthMark({ gain, compact = false }: { gain?: Rise; compact?: boolean }) {
  const { locale } = useTranslation();
  if (!gain) return null;
  const fa = locale === "fa";
  const delta = "+" + (gain.usd ? "$" : "") + gain.amount.toLocaleString("en-US", { maximumFractionDigits: 3 });
  const caption = fa ? "نسبت به دور قبل" : "vs previous round";
  return (
    <span className="scn-change" title={delta + " " + caption}>
      <span className="scn-delta" dir="ltr">
        <ArrowUpRight size={14} strokeWidth={2.5} aria-hidden="true" />
        <bdi className={compact ? "sr-only" : undefined}>{delta}</bdi>
      </span>
      <span className={compact ? "sr-only" : "scn-baseline"}>{caption}</span>
    </span>
  );
}
