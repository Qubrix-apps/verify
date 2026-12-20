export type Network = { id: number; name: string; rpc: string; explorer: string };

export const NETWORKS = {
  mainnet: { id: 4663, name: "Robinhood Chain", rpc: "https://rpc.mainnet.chain.robinhood.com", explorer: "https://robinhoodchain.blockscout.com" },
  testnet: { id: 46630, name: "Robinhood Chain Testnet", rpc: "https://rpc.testnet.chain.robinhood.com", explorer: "https://explorer.testnet.chain.robinhood.com" },
} as const satisfies Record<string, Network>;

export type NetworkName = keyof typeof NETWORKS;
