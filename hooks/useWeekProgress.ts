"use client";

import { useAccount, useReadContract } from "wagmi";
import type { Address } from "viem";

import { CHAIN_ID, FACTORY_ADDRESS } from "@/contracts/addresses";
import { factoryAbi } from "@/contracts/factoryAbi";
import { useUserRegistration } from "@/hooks/useUserRegistration";

// The factory stores leg volumes in $10 units and point counts as integers.
const LEG_UNIT_TO_USD = 10;

export interface WeekProgress {
  leftUsd: number;
  rightUsd: number;
  matchedUsd: number;
}

export function useWeekProgress(address?: Address, week?: bigint) {
  const { address: connectedAddress } = useAccount();
  const userAddress = address ?? connectedAddress;
  const { userId, currentEntrance, debt } = useUserRegistration(userAddress);

  const enabled = Boolean(userId && userId > 0 && week !== undefined);

  const { data, isLoading, isError, refetch } = useReadContract({
    chainId: CHAIN_ID,
    address: FACTORY_ADDRESS,
    abi: factoryAbi,
    functionName: "getWeekProgress",
    args: enabled ? [userId as number, week as bigint] : undefined,
    query: { enabled, refetchInterval: 20_000 },
  });

  const progress: WeekProgress | undefined = data
    ? {
        leftUsd: Number(data[0]) * LEG_UNIT_TO_USD,
        rightUsd: Number(data[1]) * LEG_UNIT_TO_USD,
        matchedUsd: Number(data[2]) * LEG_UNIT_TO_USD,
      }
    : undefined;

  const cap = currentEntrance === undefined || debt === undefined
    ? undefined
    : debt > 0n ? 0 : currentEntrance === 100 ? 8 : 1;

  return { progress, cap, isLoading, isError, refetch };
}
