# qvitrn-migrate — Q-VITRN Migration Shield Tool

Standalone, zero-dependency cross-chain migration verification toolkit for Cardano Preprod and Midnight Preview testnets (Migration Shield + Mithril finality verification + `receipt-escrow` `attestKeel` / `midnight/keel_heartbeat.compact` attestation + live read-only contract verification).

Runs on **Node.js >= 22** with built-in modules only (no `npm install`, no wallet secrets, and zero chain writes).

## 5-Minute Quickstart

```bash
# 1. Run unit and tamper-rejection tests
npm test

# 2. Verify cross-chain continuity digests, 13-word intent hash, Mithril depth, and attestKeel evidence
npm run verify-migration

# 3. Run read-only live verification against Midnight Preview indexer (5 canonical contracts)
npm run verify-live

# 4. Verify SHA-256 manifests of exported JSON bundles and Markdown reports offline
npm run verify-bundle
```

Generated bundles and Markdown reports are written to `output/` (gitignored).

## Verified Evidence Scope

- **Cross-Chain Digest Binding:** Recomputes `midnightBound = keccak256(pad32(firewallHash) || keelDigest)` (`08a36527…`) from `keelDigest` (`faaffac2…`) and confirms agreement across all 6 cross-chain evidence artifacts.
- **13-Word Packed Intent Hash:** Recomputes `keccak256` over the 13 Mode 1 intent words (`3666b150…`) stored on `intent-pin` (`a44783ba…`).
- **Keel `attestKeel` (`BikramBiswas786/receipt-escrow`):** Verifies `midnight/keel_heartbeat.compact` Preview deployment (`d4f43d24…`, attest tx `00447611…`, in-circuit Ed25519 signature verification with counter in signed message, compiled prover artifact `276,839,935` bytes).
- **Mithril Finality (Cardano Preprod):** Confirms `verified: true`, identical release-preprod genesis verification key, and finality depth `12805 >= k = 2160` blocks for recovery transaction `02b499a7…`, plus `continuity-pin` (`ac46d932…`) ↔ Cardano Preprod settlement `d35a603d…` (block `5543207`).
- **Live Read-Only Preview Indexer Checks:** Verifies `continuity-pin` (`ac46d932…`), `keel-attest-v2` (`d4f43d24…`), `exit-1` (`3f2287d2…`), `intent-pin` (`a44783ba…`), and frozen baseline `mode1` (`f125cd8d…`).

## Exact Technical Limits

- **Testnets Only:** Cardano Preprod and Midnight Preview only (`mainnet: false`).
- **No On-Chain Mithril / RISC Zero Verifier:** Compact 0.37.0 cannot verify a Mithril certificate or external SNARK proof inside a Midnight contract.
- **Indexer-Attested Cardano Checks:** Cardano Preprod verification relies on Mithril aggregator certificates and Koios indexer reads, not a trustless light client inside Midnight.
- **Not a Bridge:** Storing a continuity digest or `attestKeel` attestation on Midnight does not spend or move ADA on Cardano.
- **Cryptographic Boundary:** Compact proof is an elliptic-curve zk-SNARK; classical Ed25519; no on-chain ML-DSA (`mlDsaOnChain: false`, `endToEndPostQuantum: false`).
- **Mainnet Gate:** An independent third-party security audit is required before any mainnet deployment or production funds.
