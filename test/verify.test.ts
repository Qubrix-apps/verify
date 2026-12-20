import assert from "node:assert/strict";
import { test } from "node:test";
import { bytesToHex, hexToBytes, type Hex } from "viem";
import { check, type CodeReader } from "../src/check.ts";
import { BUILDS, identify, isQubrixContract } from "../src/verify.ts";
import runtimes from "./fixtures/runtime.json" with { type: "json" };

/** The runtime as deployed: the constructor writes its arguments into the immutable slots. */
function deployed(name: keyof typeof runtimes, seed: number): Hex {
  const bytes = hexToBytes(runtimes[name] as Hex);
  const build = BUILDS.find((b) => b.name === name)!;
  for (const [start, length] of build.immutables) bytes.fill(seed, start, start + length);
  return bytesToHex(bytes);
}

const ADDRESS = "0x1111111111111111111111111111111111111111";
const reader = (map: Record<string, Hex | undefined>): CodeReader => async (network, address) => map[`${network}:${address.toLowerCase()}`];

test("there is one build per contract", () => {
  assert.deepEqual(BUILDS.map((b) => b.name), ["ShieldedPool", "SpendVerifier", "PositionVerifier"]);
  assert.ok(BUILDS.find((b) => b.name === "ShieldedPool")!.immutables.length > 0);
});

test("each contract is identified by its own code", () => {
  for (const name of Object.keys(runtimes) as (keyof typeof runtimes)[]) assert.equal(identify(runtimes[name] as Hex), name);
});

test("a pool deployed with other constructor arguments is still identified", () => {
  assert.equal(identify(deployed("ShieldedPool", 0x11)), "ShieldedPool");
  assert.equal(identify(deployed("ShieldedPool", 0xab)), "ShieldedPool");
});

test("empty, missing and tampered code do not pass", () => {
  assert.equal(isQubrixContract(undefined), false);
  assert.equal(isQubrixContract("0x"), false);
  const tampered = hexToBytes(runtimes.ShieldedPool as Hex);
  tampered[10] ^= 1;
  assert.equal(isQubrixContract(bytesToHex(tampered)), false);
  assert.equal(isQubrixContract(bytesToHex(hexToBytes(runtimes.ShieldedPool as Hex).slice(1))), false);
});

test("a changed byte outside the immutable slots does not pass", () => {
  const code = hexToBytes(runtimes.SpendVerifier as Hex);
  code[code.length - 1] ^= 1;
  assert.equal(isQubrixContract(bytesToHex(code)), false);
});

test("check: the pool", async () => {
  const r = await check(ADDRESS, "mainnet", reader({ [`mainnet:${ADDRESS}`]: deployed("ShieldedPool", 3) }));
  assert.deepEqual([r.status, (r as { contract?: string }).contract], ["qubrix-contract", "ShieldedPool"]);
});

test("check: a verifier", async () => {
  const r = await check(ADDRESS, "mainnet", reader({ [`mainnet:${ADDRESS}`]: runtimes.PositionVerifier as Hex }));
  assert.equal((r as { contract?: string }).contract, "PositionVerifier");
});

test("check: an address with no code", async () => {
  const r = await check(ADDRESS, "mainnet", reader({ [`mainnet:${ADDRESS}`]: "0x" }));
  assert.deepEqual([r.status, (r as { foundOn?: string }).foundOn], ["no-code", undefined]);
});

test("check: another contract", async () => {
  const r = await check(ADDRESS, "mainnet", reader({ [`mainnet:${ADDRESS}`]: "0x6080" }));
  assert.equal(r.status, "other-contract");
});

test("check: a wrong network flag points to the right network", async () => {
  const r = await check(ADDRESS, "mainnet", reader({ [`testnet:${ADDRESS}`]: deployed("ShieldedPool", 2) }));
  assert.equal(r.status, "no-code");
  assert.equal((r as { foundOn?: string }).foundOn, "testnet");
});

test("check: not an address", async () => {
  assert.equal((await check("hello", "mainnet", reader({}))).status, "invalid-address");
  assert.equal((await check("0x1234", "mainnet", reader({}))).status, "invalid-address");
});

test("check: the other network failing does not break the answer", async () => {
  const read: CodeReader = async (network) => {
    if (network === "testnet") throw new Error("unreachable");
    return "0x";
  };
  assert.equal((await check(ADDRESS, "mainnet", read)).status, "no-code");
});

test("check: the checking of the same address twice gives the same answer", async () => {
  const read = reader({ [`mainnet:${ADDRESS}`]: deployed("ShieldedPool", 5) });
  assert.deepEqual(await check(ADDRESS, "mainnet", read), await check(ADDRESS, "mainnet", read));
});
