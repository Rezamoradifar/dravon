"use client";

import { useReadContracts } from "wagmi";
import type { Address } from "viem";

import { metric, validWindow } from "@/lib/growth";
import { roundWindowAbi } from "@/contracts/roundWindowAbi";
import { useDashboardData } from "@/hooks/useDashboardData";
import { CHAIN_ID } from "@/contracts/addresses";
import { useLatestRoundWindow } from "@/hooks/useLatestRoundWindow";
import { useRoundCounter } from "@/hooks/useRoundCounter";

export interface RoundHistoryPoint {
  roundsAgo: number;
  userCount: number;
  pointValue: number;
  roundPoints: number;
  roundEnteredUSD: number;
  allEnteredUSD: number;
}

export function useRoundsHistory(maxRounds = 8) {
  const { isLoading: isRoundIdLoading } = useDashboardData();
  const { address: windowAddress } = useLatestRoundWindow();
  const { roundCounter } = useRoundCounter();

  // roundsAgo 0..roundCounter are valid; one more reverts with an underflow.
  const available = roundCounter !== undefined ? Math.min(roundCounter + 1, maxRounds) : 0;
  const roundsAgoList = Array.from({ length: available }, (_, i) => i);

  const { data, isLoading } = useReadContracts({
    contracts: roundsAgoList.map((roundsAgo) => ({
      address: windowAddress,
      chainId: CHAIN_ID,
      abi: roundWindowAbi,
      functionName: "getMainBulkInfo",
      args: [BigInt(roundsAgo)],
    })),
    query: { enabled: Boolean(windowAddress) && available > 0, refetchInterval: 30_000 },
  });

  const points: RoundHistoryPoint[] = (data ?? [])
    .map((entry, i) => {
      if (!entry.result) return null;
      const [address, userCount, pointValue, roundPoints, roundEnteredUSD, allEnteredUSD] = entry.result as unknown as readonly [
        Address,
        bigint,
        string,
        bigint,
        string,
        string,
        string,
      ];
      const unit = metric(pointValue);
      const volume = metric(roundEnteredUSD);
      const total = metric(allEnteredUSD);
      if (!validWindow(address) || unit === undefined || volume === undefined || total === undefined) return null;
      return {
        roundsAgo: roundsAgoList[i],
        userCount: Number(userCount),
        pointValue: unit,
        roundPoints: Number(roundPoints),
        roundEnteredUSD: volume,
        allEnteredUSD: total,
      };
    })
    .filter((p): p is RoundHistoryPoint => p !== null)
    .reverse();

  return { points, isLoading: isLoading || isRoundIdLoading };
}
