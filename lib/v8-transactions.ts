import { formatEther, isAddressEqual, zeroAddress, type Abi, type Address, type Hash, type PublicClient } from "viem";

import { FACTORY_ADDRESS, SDX_ADDRESS, USDT_ADDRESS } from "@/contracts/addresses";
import { factoryAbi } from "@/contracts/factoryAbi";
import { roundWindowAbi } from "@/contracts/roundWindowAbi";
import { erc20FullAbi } from "@/contracts/pancakeRouterAbi";
import { contractErrorName } from "@/lib/errors";

export async function readLatestRoundWindow(client: PublicClient) {
  const address = await client.readContract({
    address: FACTORY_ADDRESS,
    abi: factoryAbi,
    functionName: "getLatestWindow",
  });
  if (address === zeroAddress) throw new Error("The current round window is unavailable.");
  return address;
}

export async function readCurrentSdx(client: PublicClient) {
  const window = await readLatestRoundWindow(client);
  const address = await client.readContract({ address: window, abi: roundWindowAbi, functionName: "sdx" });
  if (!isAddressEqual(address, SDX_ADDRESS)) throw new Error("The current window returned an unrecognized SDX address.");
  return address;
}

export function readUsdtAllowance(client: PublicClient, account: Address, spender: Address) {
  return client.readContract({
    address: USDT_ADDRESS,
    abi: erc20FullAbi,
    functionName: "allowance",
    args: [account, spender],
  });
}

export function isRoundRotation(error: unknown) {
  const name = contractErrorName(error);
  return name === "WindowClosed" || name === "OnlyLatestWindow";
}

export async function withCurrentRound<T>(client: PublicClient, prepare: (window: Address) => Promise<T>) {
  const window = await readLatestRoundWindow(client);
  try {
    return await prepare(window);
  } catch (error) {
    if (!isRoundRotation(error)) throw error;
    const updatedWindow = await readLatestRoundWindow(client);
    if (isAddressEqual(window, updatedWindow)) throw error;
    return prepare(updatedWindow);
  }
}

interface ContractWrite {
  address: Address;
  abi: Abi;
  functionName: string;
  args: readonly unknown[];
  value?: bigint;
}

export async function prepareGas(client: PublicClient, account: Address, transaction: ContractWrite) {
  const [gasPrice, balance] = await Promise.all([
    client.getGasPrice(),
    client.getBalance({ address: account }),
  ]);
  if (gasPrice <= 0n) throw new Error("Could not read the current BNB gas price.");
  const value = transaction.value ?? 0n;
  const checkBalance = (gas: bigint) => {
    const required = gas * gasPrice + value;
    if (required > balance) {
      throw new Error(`Insufficient BNB for payment and gas. Add at least ${formatEther(required - balance)} BNB.`);
    }
  };

  checkBalance(21_000n);
  const estimated = await client.estimateContractGas({ ...transaction, account });
  const gas = (estimated * 13n + 9n) / 10n;
  checkBalance(gas);
  return { gas, gasPrice };
}

export async function waitForV8Receipt(client: PublicClient, hash: Hash) {
  let wasReplaced = false;
  const receipt = await client.waitForTransactionReceipt({
    hash,
    onReplaced({ reason }) {
      wasReplaced = reason !== "repriced";
    },
  });
  if (wasReplaced) throw new Error("The wallet canceled or replaced this transaction.");
  return receipt;
}
