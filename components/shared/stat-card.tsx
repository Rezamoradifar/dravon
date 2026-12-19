"use client";

import { motion } from "framer-motion";
import type { LucideIcon } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { GrowthMark } from "@/components/shared/growth-mark";
import type { Rise } from "@/lib/growth";
import { cn } from "@/lib/utils";

export function StatCard({
  label,
  value,
  icon: Icon,
  loading,
  gain,
  hint,
  index = 0,
  className,
}: {
  label: string;
  value: React.ReactNode;
  icon?: LucideIcon;
  loading?: boolean;
  gain?: Rise;
  hint?: string;
  index?: number;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ y: 8 }}
      animate={{ y: 0 }}
      transition={{ duration: 0.35, delay: index * 0.05 }}
    >
      <Card data-up={!!gain} className={cn("card-glow scn-stat-card h-full", className)}>
        <CardContent className="flex items-start justify-between gap-4 p-5">
          <div className="min-w-0 flex-1">
            <p className="scn-stat-label text-xs font-medium uppercase tracking-wide text-muted-foreground">
              {label}
            </p>
            {loading ? (
              <Skeleton className="mt-2 h-7 w-24" />
            ) : (
              <div className="scn-stat-value mt-2 min-w-0 text-xl font-semibold" dir="auto">{value}</div>
            )}
            {!loading && <GrowthMark gain={gain} />}
            {hint && !loading && (
              <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
            )}
          </div>
          {Icon && (
            <div className="scn-stat-icon flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Icon className="h-5 w-5" />
            </div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}
