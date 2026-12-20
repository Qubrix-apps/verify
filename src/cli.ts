#!/usr/bin/env -S npx tsx
// Usage: tsx src/cli.ts <address> [--network mainnet|testnet]
// Exit code: 0 a Qubrix contract, 1 not a Qubrix contract, 2 bad input or the network could not be read.
import { check } from "./check.ts";
import { NETWORKS, type NetworkName } from "./networks.ts";

const args = process.argv.slice(2);
const flag = args.indexOf("--network");
let network: NetworkName = "mainnet";
if (flag !== -1) {
  const value = args.splice(flag, 2)[1];
  if (!value || !(value in NETWORKS)) {
    console.error(`Unknown network "${value ?? ""}". Use mainnet (4663) or testnet (46630).`);
    process.exit(2);
  }
  network = value as NetworkName;
}
const input = args[0];
if (!input || args.length > 1) {
  console.error("Usage: tsx src/cli.ts <address> [--network mainnet|testnet]");
  process.exit(2);
}

try {
  const r = await check(input, network);
  const where = NETWORKS[network];
  if (r.status === "invalid-address") {
    console.error(`"${r.input}" is not an address. Expected 0x followed by 40 hex characters.`);
    process.exit(2);
  }
  if (r.status === "qubrix-contract") {
    console.log(`${r.address} is the Qubrix ${r.contract} on ${where.name} (${where.id}).`);
    console.log(`${where.explorer}/address/${r.address}`);
    process.exit(0);
  }
  const reason = r.status === "no-code" ? `There is no contract at ${r.address} on ${where.name} (${where.id}).` : `${r.address} is a contract on ${where.name} (${where.id}), but not a Qubrix contract.`;
  console.log(`Not a Qubrix contract. ${reason}`);
  if (r.foundOn) console.log(`It is a Qubrix contract on ${NETWORKS[r.foundOn].name} (${NETWORKS[r.foundOn].id}). Run again with --network ${r.foundOn}.`);
  process.exit(1);
} catch (e) {
  console.error(`Could not read ${NETWORKS[network].name}: ${(e as Error).message.split("\n")[0]}`);
  process.exit(2);
}
