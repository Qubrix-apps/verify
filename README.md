# Qubrix verify

Checks that an address on Robinhood Chain runs one of the [Qubrix](https://qubrix-apps.vercel.app) contracts: the
`ShieldedPool` or one of its two verifiers.

A contract can copy the functions and the events of the pool, so the interface proves nothing. This check looks at the
code instead.

## How the check works

| Step | What happens |
| :--- | :--- |
| 1 | Read the runtime bytecode at the address from the RPC of the chosen network |
| 2 | Zero the immutable slots (the verifier addresses, the fee and the Poseidon addresses of the pool), which the constructor sets |
| 3 | Compare the length and the SHA-256 of the result with the builds in `src/builds/current.json` |

`current.json` is built from the artifacts in [Qubrix-apps/contracts](https://github.com/Qubrix-apps/contracts), which
that repository rebuilds from source and compares with the chain. The pool on the testnet (46630) is the same build, so it
passes too.

## Run

```bash
npm ci
npx tsx src/cli.ts <address> [--network mainnet|testnet]
```

| Network flag | Chain |
| :--- | ---: |
| `mainnet` (default) | 4663 |
| `testnet` | 46630 |

| Exit code | Meaning |
| ---: | :--- |
| 0 | A Qubrix contract |
| 1 | Not a Qubrix contract: no contract at the address, or another contract |
| 2 | Bad input (not an address, unknown network) or the network could not be read |

An address with no code, or a contract checked on the wrong network, is reported plainly. When the address is a Qubrix
contract on the other network, the message says which flag to use.

```
$ npx tsx src/cli.ts 0xb09282Fb7ba57811299096c022d69764f149022d
0xb09282Fb7ba57811299096c022d69764f149022d is the Qubrix ShieldedPool on Robinhood Chain (4663).
https://robinhoodchain.blockscout.com/address/0xb09282Fb7ba57811299096c022d69764f149022d

$ npx tsx src/cli.ts 0x0000000000000000000000000000000000000001
Not a Qubrix contract. There is no contract at 0x0000000000000000000000000000000000000001 on Robinhood Chain (4663).
```

## Use as a library

```ts
import { identify } from "./src/verify.ts";

identify(code); // "ShieldedPool", "SpendVerifier", "PositionVerifier" or undefined; code: the hex string from eth_getCode
```

## Develop

```bash
npm run typecheck
npm test
```

The tests run without a network. `test/fixtures/runtime.json` holds the runtime bytecode of the three contracts.

## Related

| Repository | What it holds |
| :--- | :--- |
| [contracts](https://github.com/Qubrix-apps/contracts) | The source and a script that rebuilds the bytecode |
| [interfaces](https://github.com/Qubrix-apps/interfaces) | The ABI and the contract addresses |

## License

[MIT](LICENSE)
