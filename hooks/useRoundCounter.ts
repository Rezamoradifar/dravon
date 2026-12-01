"use client";

import { useReadContract } from "wagmi";

import { CHAIN_ID, FACTORY_ADDRESS } from "@/contracts/addresses";
import { factoryAbi } from "@/contracts/factoryAbi";

/**
 * factory.roundCounter() - how many rounds of history the current contract has.
 * The window's history views compute `roundCounter - roundsAgo` and revert on
 * underflow, so every roundsAgo we send must be clamped to this value. The V8 factory supplies the supported range.
 */
export function useRoundCounter() {
  const { data, isLoading } = useReadContract({
    chainId: CHAIN_ID,
    address: FACTORY_ADDRESS,
    abi: factoryAbi,
    functionName: "roundCounter",
    query: { refetchInterval: 60_000 },
  });
  return { roundCounter: data === undefined ? undefined : Number(data), isLoading };
}
