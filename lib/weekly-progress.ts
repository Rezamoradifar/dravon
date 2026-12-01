export function weeklyProgressPercent(matchedUsd: number, raw: bigint, cap?: number, matchUsd?: number) {
  if (!matchUsd || cap === undefined || cap === 0) return 0;
  if (raw >= BigInt(cap)) return 100;
  return ((matchedUsd % matchUsd) / matchUsd) * 100;
}
