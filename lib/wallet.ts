import { ethers } from "ethers";

// Public Sepolia RPC — no API key required. Swap for your own Infura/Alchemy
// endpoint if you hit rate limits during the demo.
const SEPOLIA_RPC = "https://ethereum-sepolia-rpc.publicnode.com";

export interface WalletSnapshot {
  address: string;
  balanceEth: string;
  txCount: number;
  fetchedAt: string;
}

/**
 * Real, live read against Sepolia testnet — not mocked. This is the on-chain
 * grounding that gets written into Cognee memory alongside the user's stated
 * preferences, so recall() has actual facts to work with, not just chat text.
 */
export async function getWalletSnapshot(
  address: string
): Promise<WalletSnapshot> {
  if (!ethers.isAddress(address)) {
    throw new Error("Not a valid EVM address");
  }

const provider = new ethers.JsonRpcProvider(SEPOLIA_RPC, 11155111, {
  staticNetwork: true,
});

  const [balanceWei, txCount] = await Promise.all([
    provider.getBalance(address),
    provider.getTransactionCount(address),
  ]);

  return {
    address,
    balanceEth: ethers.formatEther(balanceWei),
    txCount,
    fetchedAt: new Date().toISOString(),
  };
}
