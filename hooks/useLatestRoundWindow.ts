"use client";

import * as React from "react";
import { useReadContract, useWatchContractEvent } from "wagmi";
import { isAddress, zeroAddress, type Address } from "viem";

import { CHAIN_ID, FACTORY_ADDRESS } from "@/contracts/addresses";
import { factoryAbi } from "@/contracts/factoryAbi";

const STORAGE_KEY = "round-dashboard:latest-window:v8";

function readCachedWindow(): Address | undefined {
  if (typeof window === "undefined") return undefined;
  try {
    const value = window.localStorage.getItem(STORAGE_KEY);
    return value && isAddress(value) && value !== zeroAddress ? value : undefined;
  } catch {
    return undefined;
  }
}

function writeCachedWindow(address: Address) {
  try {
    window.localStorage.setItem(STORAGE_KEY, address);
  } catch {
    // ignore quota / private-mode errors
  }
}

export function useLatestRoundWindow() {
  // The server does not have localStorage. Match its first render and restore
  // the fallback after hydration so returning visitors keep the dashboard DOM.
  const [cached, setCached] = React.useState<Address | undefined>();
  React.useEffect(() => {
    setCached(readCachedWindow());
  }, []);

  const { data, isLoading, isError, refetch } = useReadContract({
    address: FACTORY_ADDRESS,
    chainId: CHAIN_ID,
    abi: factoryAbi,
    functionName: "getLatestWindow",
    query: { refetchInterval: 15_000 },
  });

  useWatchContractEvent({
    address: FACTORY_ADDRESS,
    chainId: CHAIN_ID,
    abi: factoryAbi,
    eventName: "LatestWindowChanged",
    onLogs: () => {
      refetch();
    },
  });

  const resolved = data && data !== zeroAddress ? data : undefined;

  React.useEffect(() => {
    if (resolved) {
      setCached(resolved);
      writeCachedWindow(resolved);
    }
  }, [resolved]);

  const address = resolved ?? cached;

  return {
    address,
    /** True once we've confirmed this address directly from the factory (not a cached/fallback guess). */
    isConfirmed: Boolean(resolved),
    isLoading: isLoading && !cached,
    isError,
    refetch,
  };
}
