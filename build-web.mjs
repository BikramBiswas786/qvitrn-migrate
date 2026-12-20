#!/usr/bin/env node
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { runVerifyMigration } from "./verify-migration.mjs";
import { MIGRATION_CONTRACTS, PREVIEW_INDEXER } from "./verify-live.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
export const DEFAULT_DOCS_DIR = resolve(HERE, "docs");

function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function buildHtml(bundle, contracts) {
  const m = bundle.migration;
  const contractsJson = JSON.stringify(contracts);
  const receiptJson = JSON.stringify(bundle);
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Q-VITRN Migration Shield — Live Read-Only Verifier</title>
  <style>
    :root { --bg: #0b1020; --panel: #131b31; --border: #253252; --text: #e6ecf8; --muted: #9aa8c7; --accent: #5eead4; --ok: #4ade80; --warn: #fbbf24; --bad: #f87171; }
    * { box-sizing: border-box; }
    body { margin: 0; font-family: ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, sans-serif; background: var(--bg); color: var(--text); line-height: 1.5; }
    main { max-width: 1020px; margin: 0 auto; padding: 2rem 1.25rem 3.5rem; }
    h1 { font-size: 1.75rem; margin: 0 0 0.5rem; }
    h2 { font-size: 1.15rem; margin: 1.75rem 0 0.75rem; color: var(--accent); }
    p, li { color: var(--muted); }
    code { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 0.86em; color: var(--text); background: #0f172a; padding: 0.12rem 0.35rem; border-radius: 4px; }
    .badge { display: inline-block; font-size: 0.75rem; font-weight: 600; padding: 0.2rem 0.55rem; border-radius: 999px; border: 1px solid var(--border); background: var(--panel); color: var(--accent); margin-right: 0.4rem; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(270px, 1fr)); gap: 0.9rem; margin-top: 1rem; }
    .card { background: var(--panel); border: 1px solid var(--border); border-radius: 10px; padding: 1rem; }
    .card h3 { margin: 0 0 0.4rem; font-size: 0.98rem; color: var(--text); }
    .mono { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 0.8rem; word-break: break-all; color: var(--text); }
    .actions { display: flex; flex-wrap: wrap; gap: 0.75rem; margin: 1.25rem 0; }
    button, a.btn { appearance: none; border: 1px solid var(--accent); background: #102a38; color: var(--text); padding: 0.6rem 1rem; border-radius: 8px; font-weight: 600; font-size: 0.9rem; cursor: pointer; text-decoration: none; }
    button:hover, a.btn:hover { background: #173c4f; }
    table { width: 100%; border-collapse: collapse; margin-top: 0.75rem; background: var(--panel); border: 1px solid var(--border); border-radius: 8px; overflow: hidden; }
    th, td { text-align: left; padding: 0.65rem 0.75rem; border-bottom: 1px solid var(--border); font-size: 0.86rem; }
    th { color: var(--muted); font-weight: 600; }
    .ok { color: var(--ok); font-weight: 600; }
    .warn { color: var(--warn); font-weight: 600; }
    .bad { color: var(--bad); font-weight: 600; }
    .limits { background: #181a2b; border: 1px solid #3c365c; border-radius: 10px; padding: 1rem 1.2rem; margin-top: 1rem; }
    footer { margin-top: 2.5rem; font-size: 0.82rem; color: var(--muted); border-top: 1px solid var(--border); padding-top: 1rem; }
  </style>
</head>
<body>
  <main>
    <div>
      <span class="badge">TESTNET ONLY</span>
      <span class="badge">READ-ONLY VERIFIER</span>
      <span class="badge">ZERO DEPENDENCIES</span>
    </div>
    <h1>Q-VITRN Migration Shield — Cross-Chain Continuity &amp; Mithril Finality Verifier</h1>
    <p>Standalone browser verifier for Cardano Preprod ↔ Midnight Preview continuity bindings, Mithril finality depth, <code>attestKeel</code> receipts, and 13-word packed Mode 1 intents. Performs read-only indexer queries only; no wallet connection or chain writes.</p>

    <div class="actions">
      <button id="runLiveBtn" type="button">Run Live Midnight Preview Indexer Check</button>
      <button id="downloadBtn" type="button">Download Deterministic JSON Receipt Bundle</button>
      <a class="btn" href="./evidence.json" target="_blank" rel="noopener">Open Raw evidence.json</a>
    </div>

    <h2>Verified Cross-Chain Evidence Snapshot</h2>
    <div class="grid">
      <div class="card">
        <h3>Keel Digest &amp; Midnight Bound</h3>
        <div class="mono">keelDigest: ${escapeHtml(m.keelDigest)}</div>
        <div class="mono" style="margin-top:0.35rem;">midnightBound: ${escapeHtml(m.midnightBound)}</div>
        <p style="margin:0.4rem 0 0;">Recomputed match: <span class="ok">${escapeHtml(String(m.recomputedMidnightBoundMatch))}</span></p>
      </div>
      <div class="card">
        <h3>Cardano Preprod Mithril Finality</h3>
        <div class="mono">settlementTx: ${escapeHtml(m.continuityPin.cardanoSettlementTx)}</div>
        <p style="margin:0.4rem 0 0;">Block <code>${escapeHtml(String(m.continuityPin.cardanoSettlementBlock))}</code> · Depth <span class="ok">${escapeHtml(String(m.mithril.latestDepth))} &gt;= ${escapeHtml(String(m.mithril.kParameter))}</span> · Verified: <span class="ok">${escapeHtml(String(m.mithril.verified))}</span></p>
      </div>
      <div class="card">
        <h3>Keel attestKeel (Midnight Preview)</h3>
        <div class="mono">contract: ${escapeHtml(m.keelAttest.contract)}</div>
        <div class="mono" style="margin-top:0.35rem;">attestTx: ${escapeHtml(m.keelAttest.attestTx)}</div>
        <p style="margin:0.4rem 0 0;">In-circuit Ed25519 + counter: <span class="ok">${escapeHtml(String(m.keelAttest.inCircuitEd25519))}</span></p>
      </div>
      <div class="card">
        <h3>13-Word Packed Intent &amp; Bundle SHA-256</h3>
        <div class="mono">intentHash: ${escapeHtml(m.intentHash)}</div>
        <div class="mono" style="margin-top:0.35rem;">manifestSha256: ${escapeHtml(bundle.manifestSha256)}</div>
        <p style="margin:0.4rem 0 0;">Recomputed intent match: <span class="ok">${escapeHtml(String(m.recomputedIntentHashMatch))}</span></p>
      </div>
    </div>

    <h2>Live Read-Only Midnight Preview Indexer Checks</h2>
    <p id="liveStatus">Click <strong>Run Live Midnight Preview Indexer Check</strong> to query <code>${escapeHtml(PREVIEW_INDEXER)}</code> directly from your browser.</p>
    <table>
      <thead>
        <tr><th>Contract</th><th>Address</th><th>Expected Authority</th><th>Observed Live</th><th>State Bytes</th><th>Status</th></tr>
      </thead>
      <tbody id="liveRows"></tbody>
    </table>

    <h2>Honest Technical Limits</h2>
    <div class="limits">
      <ul>
        <li><strong>Testnets only:</strong> Cardano Preprod and Midnight Preview only (<code>mainnet: false</code>).</li>
        <li><strong>Not a bridge or on-chain light client:</strong> Storing a continuity digest or <code>attestKeel</code> attestation on Midnight does not move ADA on Cardano. Compact 0.37.0 cannot verify a Mithril certificate or external SNARK on-chain.</li>
        <li><strong>Cryptographic boundary:</strong> Compact proofs are elliptic-curve zk-SNARKs with classical Ed25519 compatibility gates and Keccak-256 preimage commitments. No on-chain ML-DSA (<code>mlDsaOnChain: false</code>) and no end-to-end post-quantum proof.</li>
        <li><strong>Review &amp; audit status:</strong> Specification draft MIP #462 is open for review (not accepted), and no independent third-party security audit is complete.</li>
      </ul>
    </div>

    <footer>
      Bikram Biswas (<code>BikramBiswas786</code>) · Repository: <a href="https://github.com/BikramBiswas786/qvitrn-migrate" style="color:var(--accent);">BikramBiswas786/qvitrn-migrate</a>
    </footer>
  </main>

  <script>
    const INDEXER = ${JSON.stringify(PREVIEW_INDEXER)};
    const CONTRACTS = ${contractsJson};
    const RECEIPT = ${receiptJson};
    const QUERY = "query($a: HexEncoded!) { contract(address: $a) { address state maintenanceAuthority { threshold counter committee { kind } } } }";

    const rowsEl = document.getElementById("liveRows");
    const statusEl = document.getElementById("liveStatus");

    function renderRows(results) {
      rowsEl.innerHTML = "";
      for (const item of results) {
        const tr = document.createElement("tr");
        const exp = item.expectedAuthority.threshold + "-of-" + item.expectedAuthority.committeeLength + " (c>=" + item.expectedAuthority.minCounter + ")";
        const obs = item.observed ? (item.observed.threshold + "-of-" + item.observed.committeeLength + " (c=" + item.observed.counter + ")") : (item.error || "pending");
        const cls = item.status === "pass" ? "ok" : (item.status === "pending" ? "warn" : "bad");
        tr.innerHTML =
          "<td><code>" + item.id + "</code></td>" +
          "<td><code>" + item.address.slice(0, 14) + "…</code></td>" +
          "<td>" + exp + "</td>" +
          "<td>" + obs + "</td>" +
          "<td>" + (item.stateBytes ?? "-") + "</td>" +
          "<td class='" + cls + "'>" + item.status + "</td>";
        rowsEl.appendChild(tr);
      }
    }

    renderRows(CONTRACTS.map((c) => ({ ...c, status: "pending" })));

    document.getElementById("runLiveBtn").addEventListener("click", async () => {
      statusEl.textContent = "Querying Midnight Preview indexer (read-only)...";
      const out = [];
      for (const c of CONTRACTS) {
        try {
          const res = await fetch(INDEXER, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ query: QUERY, variables: { a: c.address } }),
          });
          if (!res.ok) throw new Error("HTTP " + res.status);
          const body = await res.json();
          const ct = body.data && body.data.contract;
          if (!ct || !ct.state) throw new Error("No contract state");
          const auth = ct.maintenanceAuthority || {};
          const committeeLength = Array.isArray(auth.committee) ? auth.committee.length : null;
          const ok = auth.threshold === c.expectedAuthority.threshold && committeeLength === c.expectedAuthority.committeeLength && auth.counter >= c.expectedAuthority.minCounter;
          out.push({ ...c, observed: { threshold: auth.threshold, committeeLength, counter: auth.counter }, stateBytes: ct.state.length / 2, status: ok ? "pass" : "fail" });
        } catch (err) {
          out.push({ ...c, error: String(err.message || err), status: "error" });
        }
      }
      renderRows(out);
      const passed = out.filter((x) => x.status === "pass").length;
      statusEl.textContent = "Live check finished: " + passed + "/" + out.length + " Midnight Preview contracts passed.";
    });

    document.getElementById("downloadBtn").addEventListener("click", () => {
      const blob = new Blob([JSON.stringify(RECEIPT, null, 2) + "\\n"], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "qvitrn-migrate-receipt.json";
      a.click();
      URL.revokeObjectURL(url);
    });
  </script>
</body>
</html>
`;
}

export function runBuildWeb(options = {}) {
  const docsDir = options.docsDir ? resolve(options.docsDir) : DEFAULT_DOCS_DIR;
  const { bundle } = runVerifyMigration({ writeFiles: false });
  const html = buildHtml(bundle, MIGRATION_CONTRACTS);

  mkdirSync(docsDir, { recursive: true });
  const htmlPath = join(docsDir, "index.html");
  const jsonPath = join(docsDir, "evidence.json");
  writeFileSync(htmlPath, html, "utf8");
  writeFileSync(jsonPath, `${JSON.stringify(bundle, null, 2)}\n`, "utf8");

  return { htmlPath, jsonPath, manifestSha256: bundle.manifestSha256 };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const res = runBuildWeb();
  console.log(JSON.stringify({ ok: true, ...res }, null, 2));
}
