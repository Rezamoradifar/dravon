"use client";

import { useReadContracts } from "wagmi";

import { CHAIN_ID } from "@/contracts/addresses";
import { roundWindowAbi } from "@/contracts/roundWindowAbi";
import { useLatestRoundWindow } from "@/hooks/useLatestRoundWindow";

export function useDashboardData() {
  const { address: windowAddress, isLoading: isWindowLoading, isError: isWindowError } = useLatestRoundWindow();
  const contract = { chainId: CHAIN_ID, address: windowAddress, abi: roundWindowAbi } as const;

  const { data, isLoading, isError, refetch } = useReadContracts({
    contracts: [
      { ...contract, functionName: "roundId" },
      { ...contract, functionName: "stabilizedPointValue" },
      { ...contract, functionName: "stableToken" },
      { ...contract, functionName: "wrappedToken" },
      { ...contract, functionName: "isClosed" },
    ],
    query: { enabled: Boolean(windowAddress), refetchInterval: 20_000 },
  });

  const [roundId, stabilizedPointValue, stableToken, wrappedToken, isClosed] =
    data ?? [];

  return {
    isLoading: isWindowLoading || isLoading,
    isError: isWindowError || isError,
    refetch,
    windowAddress,
    roundId: roundId?.result as bigint | undefined,
    latestWindow: windowAddress,
    stabilizedPointValue: stabilizedPointValue?.result as bigint | undefined,
    stableToken: stableToken?.result as `0x${string}` | undefined,
    wrappedToken: wrappedToken?.result as `0x${string}` | undefined,
    isClosed: isClosed?.result as boolean | undefined,
  };
}
