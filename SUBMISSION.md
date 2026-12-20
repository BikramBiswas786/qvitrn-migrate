# Q-VITRN Migration Shield (`qvitrn-migrate`) — Submission Packet

- **Repository:** https://github.com/BikramBiswas786/qvitrn-migrate
- **Live Read-Only Web Verifier (GitHub Pages):** https://bikrambiswas786.github.io/qvitrn-migrate/
- **Author:** Bikram Biswas (`BikramBiswas786`)

## Problem

When an organization migrates accounts or treasuries across chains (Cardano Preprod ↔ Midnight Preview) or across cryptographic verifier upgrades, operators need an independent, reproducible way to verify that cross-chain continuity digests, packed intent hashes, and Cardano Mithril finality proofs match live indexed on-chain state without trusting a proprietary backend or exposing wallet keys.

## Architecture

```mermaid
flowchart LR
  A[Cardano Preprod Settlement\nd35a603d... block 5543207\nMithril depth 12805 >= 2160] --> B[keelDigest faaffac2...\n+ firewall 6a952eb4...]
  B --> C[Keccak-256 Binding\nmidnightBound 08a36527...]
  C --> D[Midnight Preview Contracts\ncontinuity-pin / keel-attest-v2 /\nexit-1 / intent-pin / mode1]
  D --> E[qvitrn-migrate CLI & docs/ Web Verifier\nRead-only Indexer Checks + SHA-256 Bundle]
```

## Verified Testnet Evidence

- **Cross-Chain Digest Binding:** Recomputes `midnightBound = keccak256(pad32(firewall) || keelDigest)` (`08a36527…`) from `keelDigest` (`faaffac2…`) across six evidence artifacts.
- **Mithril Finality (Cardano Preprod):** `verified: true`, `release-preprod` genesis verification key match, depth `12805 >= k = 2160` blocks, Cardano settlement `d35a603d…` (block `5543207`) linked to `continuity-pin` (`ac46d932…`).
- **Keel `attestKeel` (`midnight/keel_heartbeat.compact`):** Preview contract `d4f43d24…`, deploy tx `00cf5311…`, attest tx `00447611…` (in-circuit Ed25519 signature verification with counter in signed message).
- **13-Word Packed Intent & Live Preview Indexer:** Recomputes `keccak256` (`3666b150…`) on `intent-pin` (`a44783ba…`) and verifies all 5 Preview contracts live (`continuity-pin`, `keel-attest-v2`, `exit-1`, `intent-pin`, `mode1`).

## 5-Minute Judge Reproduction

```bash
git clone https://github.com/BikramBiswas786/qvitrn-migrate.git
cd qvitrn-migrate
npm test
npm run verify-migration
npm run verify-live
npm run verify-bundle
npm run build-web
```

Runs on **Node.js >= 22** with zero npm dependencies, zero wallet secrets, and zero chain writes.

## Exact Cryptographic & Operational Limits

- **Testnets Only:** Cardano Preprod and Midnight Preview only (`mainnet: false`).
- **Not a Bridge or On-Chain Light Client:** Writing a continuity digest or `attestKeel` attestation on Midnight does not move ADA on Cardano. Compact `0.37.0` cannot verify Mithril certificates or external SNARKs on-chain.
- **Cryptographic Boundary:** Elliptic-curve zk-SNARK; classical Ed25519 compatibility gates; Keccak-256 preimage commitments; no on-chain ML-DSA (`mlDsaOnChain: false`); not end-to-end post-quantum.
- **Specification & Audit Gate:** Underlying specification draft MIP #462 is open for review (not accepted), and no independent third-party security audit is complete.
