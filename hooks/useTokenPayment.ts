"use client";

import * as React from "react";
import { toast } from "sonner";
import {
  useAccount,
  useReadContract,
  useWriteContract,
  usePublicClient,
} from "wagmi";
import { isAddressEqual, parseUnits, parseEther } from "viem";

import { CHAIN_ID, USDT_ADDRESS } from "@/contracts/addresses";
import { useLatestRoundWindow } from "@/hooks/useLatestRoundWindow";
import { prepareGas, readLatestRoundWindow, readUsdtAllowance, waitForV8Receipt } from "@/lib/v8-transactions";

import { erc20FullAbi } from "@/contracts/pancakeRouterAbi";
import { useNativePrice } from "@/hooks/useNativePrice";
import { parseContractError } from "@/lib/errors";

export type PaymentMethod = "usdt" | "bnb";

/**
 * The Window contract charges exactly `costUsd` USDT (18 decimals on BSC), payable
 * either directly (requires an ERC20 approval to `spender`) or by sending BNB as
 * `msg.value`, which the contract swaps for the exact USDT amount via PancakeSwap V3
 * and refunds any unused BNB. This hook manages both paths.
 */
export function useTokenPayment(
  costUsd: number | undefined,
  nativeBalance?: bigint,
) {
  const { address, chainId } = useAccount();
  const publicClient = usePublicClient({ chainId: CHAIN_ID });
  const { address: spender, refetch: refetchWindow } = useLatestRoundWindow();
  const approvalInFlight = React.useRef(false);
  const [method, setMethod] = React.useState<PaymentMethod>("usdt");
  const [bnbAmount, setBnbAmount] = React.useState("");
  const [isApproving, setIsApproving] = React.useState(false);

  const { writeContractAsync } = useWriteContract();
  const { price: bnbPrice } = useNativePrice();

  const requiredUsdt = costUsd !== undefined ? parseUnits(costUsd.toFixed(6), 18) : undefined;

  const { data: allowance, refetch: refetchAllowance } = useReadContract({
    address: USDT_ADDRESS,
    chainId: CHAIN_ID,
    abi: erc20FullAbi,
    functionName: "allowance",
    args: address && spender ? [address, spender] : undefined,
    query: { enabled: Boolean(address && spender), refetchInterval: 15_000 },
  });

  const needsApproval =
    method === "usdt" &&
    requiredUsdt !== undefined &&
    (allowance === undefined || allowance < requiredUsdt);

  /**
   * The contract swaps sent BNB for the exact required USDT internally via
   * PancakeSwap and refunds any unused BNB. Our BNB estimate here comes from an
   * off-chain price feed (Chainlink/CoinGecko) that never matches the pool's
   * spot price to the cent and doesn't include the swap's own fee, so an amount
   * computed from the raw USD cost can land just short and revert. This fixed
   * cent buffer absorbs that ordinary drift on top of the 5% safety margin below.
   */
  const PAYMENT_BUFFER_USD = 0.01;

  const estimatedBnb =
    costUsd !== undefined && bnbPrice ? (costUsd + PAYMENT_BUFFER_USD) / bnbPrice : undefined;

  React.useEffect(() => {
    if (estimatedBnb !== undefined && bnbAmount === "") {
      setBnbAmount((estimatedBnb * 1.05).toFixed(6));
    }
    // Only seed the default once an estimate first becomes available.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [estimatedBnb !== undefined]);

  async function approve() {
    if (!publicClient || !address || requiredUsdt === undefined || approvalInFlight.current) return;
    if (chainId !== CHAIN_ID) {
      toast.error("Switch your wallet to BNB Smart Chain.");
      return;
    }
    approvalInFlight.current = true;
    setIsApproving(true);
    const toastId = toast.loading("Checking the current round...");
    try {
      const window = await readLatestRoundWindow(publicClient);
      if (await readUsdtAllowance(publicClient, address, window) >= requiredUsdt) {
        toast.success("USDT already approved for this round", { id: toastId });
        return;
      }

      const transaction = {
        address: USDT_ADDRESS,
        abi: erc20FullAbi,
        functionName: "approve",
        args: [window, requiredUsdt],
      } as const;
      const gas = await prepareGas(publicClient, address, transaction);
      const current = await readLatestRoundWindow(publicClient);
      if (!isAddressEqual(current, window)) {
        throw new Error("The round changed. Approve USDT for the new round.");
      }
      toast.loading("Approve USDT spending in your wallet...", { id: toastId });
      const txHash = await writeContractAsync({ ...transaction, ...gas, account: address, chainId: CHAIN_ID });
      const receipt = await waitForV8Receipt(publicClient, txHash);
      if (receipt.status !== "success") throw new Error("USDT approval reverted.");
      const latest = await readLatestRoundWindow(publicClient);
      if (!isAddressEqual(latest, window)) {
        throw new Error("The round changed after approval. Approve USDT again for the new round.");
      }
      if (await readUsdtAllowance(publicClient, address, latest) < requiredUsdt) {
        throw new Error("The current round does not have enough USDT allowance.");
      }
      toast.success("USDT approved", { id: toastId });
    } catch (error) {
      toast.error("Approval incomplete", { id: toastId, description: parseContractError(error) });
    } finally {
      await refetchWindow();
      if (spender) await refetchAllowance();
      approvalInFlight.current = false;
      setIsApproving(false);
    }
  }

  let value: bigint | undefined;
  let isPaymentValid = false;
  let hasInsufficientBnbBalance = false;
  if (method === "usdt") {
    isPaymentValid = !needsApproval && requiredUsdt !== undefined;
    value = undefined;
  } else {
    const parsedBnb = /^(?:\d+(?:\.\d{0,18})?|\.\d{1,18})$/.test(bnbAmount) && Number(bnbAmount) > 0 ? parseEther(bnbAmount) : undefined;
    hasInsufficientBnbBalance =
      parsedBnb !== undefined && nativeBalance !== undefined && parsedBnb > nativeBalance;
    isPaymentValid = parsedBnb !== undefined && !hasInsufficientBnbBalance;
    value = parsedBnb;
  }

  return {
    method,
    setMethod,
    requiredUsdt,
    allowance,
    needsApproval,
    hasInsufficientBnbBalance,
    approve,
    isApproving,
    bnbAmount,
    setBnbAmount,
    estimatedBnb,
    value,
    isPaymentValid,
  };
}
