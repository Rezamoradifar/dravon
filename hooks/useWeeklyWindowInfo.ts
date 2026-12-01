"use client";

import { useAccount, useReadContract } from "wagmi";
import type { Address } from "viem";

import { factoryAbi } from "@/contracts/factoryAbi";
import { weeklyWindowAbi } from "@/contracts/weeklyWindowAbi";
import { CHAIN_ID, FACTORY_ADDRESS } from "@/contracts/addresses";
import { useLatestWeeklyWindow } from "@/hooks/useLatestWeeklyWindow";
import type { UserWeekInfo, WeekBulkInfo } from "@/types/contract";

export function useWeeklyWindowInfo(userAddr?: Address) {
  const { address: windowAddress, isLoading: isWindowLoading, isError: isWindowError } = useLatestWeeklyWindow();
  const { address: connectedAddress } = useAccount();
  const userAddress = userAddr ?? connectedAddress;
  const { data: matchUnit } = useReadContract({
    address: FACTORY_ADDRESS,
    abi: factoryAbi,
    chainId: CHAIN_ID,
    functionName: "WEEK_MATCH_UNIT",
    query: { staleTime: Infinity },
  });

  const {
    data: bulkData,
    isLoading: isBulkLoading,
    isError: isBulkError,
    refetch: refetchBulk,
  } = useReadContract({
    chainId: CHAIN_ID,
    address: windowAddress,
    abi: weeklyWindowAbi,
    functionName: "getWeekBulkInfo",
    query: { enabled: Boolean(windowAddress), refetchInterval: 20_000 },
  });

  const {
    data: userData,
    isLoading: isUserLoading,
    refetch: refetchUser,
  } = useReadContract({
    chainId: CHAIN_ID,
    address: windowAddress,
    abi: weeklyWindowAbi,
    functionName: "getUserWeekInfo",
    args: userAddress ? [userAddress] : undefined,
    query: { enabled: Boolean(windowAddress && userAddress), refetchInterval: 20_000 },
  });

  const week: WeekBulkInfo | undefined = bulkData
    ? {
        week: bulkData[0],
        pool: bulkData[1],
        points: bulkData[2],
        earners: bulkData[3],
        paidSoFar: bulkData[4],
        ended: bulkData[5],
        finished: bulkData[6],
        pointValue: bulkData[7],
      }
    : undefined;

  const user: UserWeekInfo | undefined = userData
    ? {
        matched: userData[0],
        raw: userData[1],
        credited: userData[2],
        owed: userData[3],
      }
    : undefined;

  return {
    week,
    user,
    matchUsd: matchUnit ? Number(matchUnit) * 10 : undefined,
    isLoading: isWindowLoading || isBulkLoading || isUserLoading,
    isError: isWindowError || isBulkError,
    refetch: () => {
      if (windowAddress) void refetchBulk();
      if (windowAddress && userAddress) void refetchUser();
    },
  };
}
