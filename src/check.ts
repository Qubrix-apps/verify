import { createPublicClient, getAddress, http, isAddress, type Address } from "viem";
import { NETWORKS, type NetworkName } from "./networks.ts";
import { identify } from "./verify.ts";

export type Result =
  | { status: "qubrix-contract"; contract: string; address: Address; network: NetworkName }
  | { status: "no-code"; address: Address; network: NetworkName; foundOn?: NetworkName }
  | { status: "other-contract"; address: Address; network: NetworkName; foundOn?: NetworkName }
  | { status: "invalid-address"; input: string };

/** Reads the code of an address; `undefined` when there is none. Throws when the RPC cannot be reached. */
export type CodeReader = (network: NetworkName, address: Address) => Promise<`0x${string}` | undefined>;

export const readCodeFromRpc: CodeReader = async (network, address) => {
  const client = createPublicClient({ transport: http(NETWORKS[network].rpc, { timeout: 10_000, retryCount: 1 }) });
  return client.getCode({ address });
};

const other = (n: NetworkName): NetworkName => (n === "mainnet" ? "testnet" : "mainnet");

/** Checks one address. When it is not a Qubrix contract on `network`, the other network is tried so a wrong flag is explained. */
export async function check(input: string, network: NetworkName, read: CodeReader = readCodeFromRpc): Promise<Result> {
  if (!isAddress(input, { strict: false })) return { status: "invalid-address", input };
  const address = getAddress(input.toLowerCase());
  const code = await read(network, address);
  const contract = identify(code);
  if (contract) return { status: "qubrix-contract", contract, address, network };
  let foundOn: NetworkName | undefined;
  try {
    if (identify(await read(other(network), address))) foundOn = other(network);
  } catch {
    // The other network is only a hint.
  }
  const hasCode = !!code && code !== "0x";
  return hasCode ? { status: "other-contract", address, network, foundOn } : { status: "no-code", address, network, foundOn };
}
