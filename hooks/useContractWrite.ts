"use client";

import * as React from "react";
import { toast } from "sonner";
import {
  useWriteContract,
  usePublicClient,
  useAccount,
} from "wagmi";
import { parseUnits, type Abi, type Hash } from "viem";
import { bsc } from "wagmi/chains";

import { CHAIN_ID } from "@/contracts/addresses";
import { sdxAbi } from "@/contracts/sdxAbi";
import { prepareGas, readCurrentSdx, readUsdtAllowance, waitForV8Receipt, withCurrentRound } from "@/lib/v8-transactions";
import { tierByEntrance, tierCostUsd } from "@/lib/packages";
import { roundWindowAbi } from "@/contracts/roundWindowAbi";
import { parseContractError } from "@/lib/errors";
import { explorerTxLink } from "@/lib/format";
import { fireConfetti } from "@/lib/confetti";
import { vibrate } from "@/lib/haptics";
import { speakWelcome } from "@/lib/voice";
import { pushNotification } from "@/lib/notifications";
import { logActivity, updateActivityStatus } from "@/hooks/useActivityLog";
import { useLatestRoundWindow } from "@/hooks/useLatestRoundWindow";

export type RoundWindowFunctionName =
  | "begin"
  | "chargeAccount"
  | "distributeMatchingBonuses"
  | "voteShutdown"
  | "terminateAccount"
  | "resetWalletAddress";

export function useContractWrite(functionName: RoundWindowFunctionName | "burn") {
  const { address, chainId } = useAccount();
  const publicClient = usePublicClient({ chainId: CHAIN_ID });
  const { refetch: refreshWindow } = useLatestRoundWindow();
  const [estimatedGas, setEstimatedGas] = React.useState<bigint | null>(null);
  const [isEstimating, setIsEstimating] = React.useState(false);
  const [isPreparing, setIsPreparing] = React.useState(false);
  const inFlight = React.useRef(false);

  const { writeContractAsync, data: hash, reset } = useWriteContract();
  const [outcome, setOutcome] = React.useState<"idle" | "confirmed" | "reverted">("idle");

  async function prepare(args: readonly unknown[], value?: bigint) {
    if (!publicClient || !address) throw new Error("Connect your wallet first.");
    if (chainId !== CHAIN_ID) throw new Error("Switch your wallet to BNB Smart Chain.");

    const account = address;
    if (functionName === "burn") {
      const token = await readCurrentSdx(publicClient);
      const transaction = { address: token, abi: sdxAbi, functionName, args } as const;
      const gas = await prepareGas(publicClient, account, transaction);
      return { ...transaction, ...gas, account, chainId: CHAIN_ID };
    }

    return withCurrentRound(publicClient, async (window) => {
      if ((functionName === "begin" || functionName === "chargeAccount") && !value) {
        const tier = tierByEntrance(Number(args[0]));
        if (!tier) throw new Error("Choose a valid package.");
        const amount = tierCostUsd(tier.entrance);
        const allowance = await readUsdtAllowance(publicClient, account, window);
        if (allowance < parseUnits(String(amount), 18)) {
          throw new Error("Approve USDT for the current round before continuing.");
        }
      }

      const transaction = { address: window, abi: roundWindowAbi, functionName, args, value };
      const gas = await prepareGas(publicClient, account, transaction);
      return { ...transaction, ...gas, account, chainId: CHAIN_ID };
    });
  }

  async function estimateGas(args: readonly unknown[], value?: bigint) {
    setIsEstimating(true);
    try {
      const { gas } = await prepare(args, value);
      setEstimatedGas(gas);
      return gas;
    } catch (error) {
      setEstimatedGas(null);
      toast.error(parseContractError(error));
      return null;
    } finally {
      setIsEstimating(false);
    }
  }

  async function execute(args: readonly unknown[], value?: bigint) {
    if (inFlight.current) return null;
    inFlight.current = true;
    setIsPreparing(true);
    reset();
    setOutcome("idle");
    let txHash: Hash | undefined;
    const toastId = toast.loading("Checking the transaction...");
    try {
      const prepared = await prepare(args, value);
      setEstimatedGas(prepared.gas);
      toast.loading("Confirm the transaction in your wallet...", { id: toastId });
      txHash = await writeContractAsync({ ...prepared, abi: prepared.abi as Abi });

      if (address) logActivity({ hash: txHash, functionName, from: address });

      const link = explorerTxLink(CHAIN_ID, bsc.blockExplorers.default.url, txHash);
      toast.loading("Transaction submitted, waiting for confirmation...", {
        id: toastId,
        description: link ?? txHash,
      });

      if (!publicClient) throw new Error("The BSC connection is unavailable.");
      const receipt = await waitForV8Receipt(publicClient, txHash);

      if (receipt.status === "reverted") {
        setOutcome("reverted");
        void refreshWindow();
        updateActivityStatus(txHash, "failed");
        toast.error("Transaction reverted on-chain. Check the current round before retrying.", { id: toastId });
        if (address) {
          pushNotification({
            kind: "tx-failed",
            owner: address,
            titleKey: "notifications.txFailed",
            bodyKey: "notifications.txFailedBody",
            bodyParams: { function: functionName },
          });
        }
        vibrate("error");
        return null;
      }

      setOutcome("confirmed");
      updateActivityStatus(txHash, "confirmed");
      const confirmedLink = explorerTxLink(CHAIN_ID, bsc.blockExplorers.default.url, receipt.transactionHash);
      toast.success("Transaction confirmed", {
        id: toastId,
        description: confirmedLink ?? receipt.transactionHash,
      });
      if (address) {
        pushNotification({
          kind: "tx-confirmed",
          owner: address,
          titleKey: "notifications.txConfirmed",
          bodyKey: "notifications.txConfirmedBody",
          bodyParams: { function: functionName },
        });
      }
      fireConfetti();
      vibrate("success");
      // Only the very first "begin" call is a new registration - chargeAccount
      // and everything else already has a user, so this stays a one-time
      // welcome moment rather than firing on every confirmed transaction.
      if (functionName === "begin") speakWelcome();
      return receipt.transactionHash;
    } catch (error) {
      void refreshWindow();
      toast.error(txHash ? "Transaction confirmation unavailable" : "Transaction failed", {
        id: toastId,
        description: parseContractError(error),
      });
      vibrate("error");
      throw error;
    } finally {
      inFlight.current = false;
      setIsPreparing(false);
    }
  }

  return {
    execute,
    estimateGas,
    estimatedGas,
    isEstimating,
    isSigning: isPreparing && !hash,
    isConfirming: isPreparing && Boolean(hash),
    isConfirmed: outcome === "confirmed",
    isReceiptError: outcome === "reverted",
    hash,
  };
}
