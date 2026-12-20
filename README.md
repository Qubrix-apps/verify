# Qubrix verify

Checks that an address on Robinhood Chain (chain ID 4663) runs one of the [Qubrix](https://qubrix-apps.vercel.app)
contracts, from your own machine, with your own RPC if you like. Nothing is signed or sent.

```bash
git clone https://github.com/Qubrix-apps/verify && cd verify
npm ci
npx tsx src/cli.ts <address> [--network mainnet|testnet]
```

A contract can copy the functions and the events of the pool, so the interface proves nothing. This check looks at the
code instead:

1. **Code.** It reads the runtime bytecode at the address from the RPC of the chosen network.
2. **Immutables.** It zeroes the immutable slots (the verifier addresses, the fee and the Poseidon addresses of the pool),
   which the constructor sets.
3. **Match.** It compares the length and the SHA-256 of the result with the builds in `src/builds/current.json`, which
   is made from the artifacts in [Qubrix-apps/contracts](https://github.com/Qubrix-apps/contracts). That repository
   rebuilds them from source and compares them with the chain. The pool on the testnet (46630) is the same build, so it
   passes too.

```
$ npx tsx src/cli.ts 0xb09282Fb7ba57811299096c022d69764f149022d
0xb09282Fb7ba57811299096c022d69764f149022d is the Qubrix ShieldedPool on Robinhood Chain (4663).
https://robinhoodchain.blockscout.com/address/0xb09282Fb7ba57811299096c022d69764f149022d

$ npx tsx src/cli.ts 0x0000000000000000000000000000000000000001
Not a Qubrix contract. There is no contract at 0x0000000000000000000000000000000000000001 on Robinhood Chain (4663).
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

## More

- As a library: `identify(code)` from `./src/verify.ts` returns `"ShieldedPool"`, `"SpendVerifier"`, `"PositionVerifier"`
  or `undefined`; `code` is the hex string from `eth_getCode`.
- `npm run typecheck` and `npm test` run without a network. `test/fixtures/runtime.json` holds the runtime bytecode of the
  three contracts.
- [contracts](https://github.com/Qubrix-apps/contracts) rebuilds the bytecode from source, and
  [interfaces](https://github.com/Qubrix-apps/interfaces) lists the addresses.

## License

MIT
