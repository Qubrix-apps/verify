// Checks that on-chain runtime bytecode is exactly one of the Qubrix contracts. A contract can copy the interface
// and the events of the pool, so only the code proves what an address runs.
import { createHash } from "node:crypto";
import { hexToBytes, type Hex } from "viem";
import current from "./builds/current.json" with { type: "json" };

export type Build = { name: string; runtimeLength: number; immutables: number[][]; maskedRuntimeSha256: string };

/** The three contracts of the mainnet deployment: the pool and its two verifiers. */
export const BUILDS: Build[] = current;

/** The name of the Qubrix contract that `code` is once the immutable slots are zeroed, or `undefined`. */
export function identify(code: Hex | undefined, builds: Build[] = BUILDS): string | undefined {
  if (!code || code === "0x") return undefined;
  const raw = hexToBytes(code);
  return builds.find((b) => {
    if (raw.length !== b.runtimeLength) return false;
    const bytes = raw.slice();
    for (const [start, length] of b.immutables) bytes.fill(0, start, start + length);
    return createHash("sha256").update(bytes).digest("hex") === b.maskedRuntimeSha256;
  })?.name;
}

/** True when `code` is one of the Qubrix contracts. */
export const isQubrixContract = (code: Hex | undefined, builds: Build[] = BUILDS): boolean => identify(code, builds) !== undefined;
