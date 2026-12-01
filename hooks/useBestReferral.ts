"use client";

import { useReadContract } from "wagmi";
import type { Address } from "viem";

import { roundWindowAbi } from "@/contracts/roundWindowAbi";
import { CHAIN_ID } from "@/contracts/addresses";
import { useLatestRoundWindow } from "@/hooks/useLatestRoundWindow";

export function useBestReferral(direct: Address | undefined) {
  const { address: windowAddress } = useLatestRoundWindow();

  const { data, isLoading, refetch } = useReadContract({
    chainId: CHAIN_ID,
    address: windowAddress,
    abi: roundWindowAbi,
    functionName: "getBestReferralForDirect",
    args: direct ? [direct] : undefined,
    query: { enabled: Boolean(windowAddress && direct) },
  });

  return { referral: data as Address | undefined, isLoading, refetch };
}
