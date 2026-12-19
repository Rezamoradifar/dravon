"use client";

import type { LucideIcon } from "lucide-react";

import { useCountUp } from "@/hooks/useCountUp";
import type { Rise } from "@/lib/growth";
import { GrowthMark } from "@/components/shared/growth-mark";
import { cn } from "@/lib/utils";

export function PulseStat({
  label,
  value,
  gain,
  prefix = "",
  suffix = "",
  icon: Icon,
  accent = "primary",
}: {
  label: string;
  value?: number;
  gain?: Rise;
  prefix?: string;
  suffix?: string;
  icon: LucideIcon;
  accent?: "primary" | "accent-2";
}) {
  const animated = useCountUp(value ?? 0);
  const display = Number.isInteger(value)
    ? Math.round(animated).toLocaleString("en-US")
    : animated.toLocaleString("en-US", { maximumFractionDigits: 3, minimumFractionDigits: 2 });

  return (
    <div data-up={!!gain} className="scn-pulse-stat relative overflow-hidden rounded-2xl border border-border/60 bg-card/40 p-6 text-center backdrop-blur-sm">
      <div
        className={cn(
          "pointer-events-none absolute inset-0 opacity-[0.15] blur-2xl",
          accent === "primary" ? "bg-primary" : "bg-[hsl(var(--accent-2))]",
        )}
      />
      <Icon
        className={cn(
          "relative mx-auto mb-3 h-6 w-6",
          accent === "primary" ? "text-primary" : "text-[hsl(var(--accent-2))]",
        )}
      />
      <div dir="ltr"
        className={cn(
          "scn-number relative text-4xl font-bold tabular-nums tracking-tight md:text-5xl",
          accent === "primary" ? "text-primary" : "text-[hsl(var(--accent-2))]",
        )}
      >
        {value === undefined ? "—" : <>{prefix}{display}{suffix}</>}
      </div>
      <p className="relative mt-2 text-xs uppercase tracking-widest text-muted-foreground">{label}</p>
      <GrowthMark gain={gain} />
    </div>
  );
}
