import type { Address } from "viem";

export const CHAIN_ID = 56;
export const FACTORY_ADDRESS = "0x60B97f9100815A7A7ce5BD1F7a37CEaEe0aF0490" as const;
export const USDT_ADDRESS = "0x55d398326f99059fF775485246999027B3197955" as const;
export const SDX_ADDRESS = "0xb8dE1fA660e1f061693511156b269d133eCB8244" as const;

export const ADMIN_ADDRESS = process.env.NEXT_PUBLIC_ADMIN_ADDRESS as Address | undefined;
