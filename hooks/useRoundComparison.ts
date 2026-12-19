"use client";

import { useMainBulkInfo } from "@/hooks/useMainBulkInfo";
import { comparableRounds, compareRounds, validWindow } from "@/lib/growth";

// Same wagmi cache keys for the landing page, dashboard hero, cards and Pulse.
// Never compare the oldest clamped entry to itself or an uncreated window.
export function useRoundComparison(roundsAgo = 0) {
  const current = useMainBulkInfo(roundsAgo);
  const previous = useMainBulkInfo(roundsAgo + 1);
  const info = !current.isError && validWindow(current.info?.roundWindow) ? current.info : undefined;
  const adjacent = previous.roundsAgo === roundsAgo + 1 && current.roundsAgo === roundsAgo;
  const before = adjacent && !previous.isError ? previous.info : undefined;
  return { ...current, info, gains: compareRounds(info, before), comparable: comparableRounds(info, before) };
}
