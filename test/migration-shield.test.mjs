import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import { blake2b256Hex, canonicalJson, keccak256Hex } from "../lib/crypto.mjs";
import { verifyBundleFile, verifyOutputDirectory } from "../verify-bundle.mjs";
import { MIGRATION_CONTRACTS, runVerifyLive } from "../verify-live.mjs";
import { runVerifyMigration } from "../verify-migration.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(HERE, "..");

test("Keccak-256 and BLAKE2b-256 match standard test vectors", () => {
  assert.equal(keccak256Hex(""), "c5d2460186f7233c927e7db2dcc703c0e500b653ca82273b7bfad8045d85a470");
  assert.equal(blake2b256Hex(""), "0e5751c026e543b2e8ab2eb06099daa1d1e5df47778f7787faab45cdf12fe3a8");
});

test("Migration verifier recomputes midnightBound, 13-word intentHash, Mithril depth, and attestKeel evidence", () => {
  const dir = mkdtempSync(join(tmpdir(), "qvitrn-migrate-"));
  try {
    const a = runVerifyMigration({ outDir: dir });
    const b = runVerifyMigration({ outDir: dir, writeFiles: false });
    assert.equal(a.bundle.status, "pass");
    assert.equal(a.bundle.manifestSha256, b.bundle.manifestSha256);
    assert.equal(canonicalJson(a.bundle), canonicalJson(b.bundle));
    assert.equal(a.bundle.migration.recomputedMidnightBoundMatch, true);
    assert.equal(a.bundle.migration.recomputedIntentHashMatch, true);
    assert.equal(a.bundle.migration.mithril.latestDepthMeetsK, true);
    assert.equal(a.bundle.migration.keelAttest.contract, "d4f43d2419315eab704dae64872607ef491c5be633915bdf7d525c25854a3fb2");
    assert.equal(a.bundle.migration.keelAttest.signatureCheckedInCircuit, true);
    assert.equal(a.bundle.claims.onChainMithrilVerifier, false);
    assert.equal(verifyBundleFile(a.bundlePath).ok, true);

    const report = readFileSync(a.reportPath, "utf8");
    writeFileSync(a.reportPath, `${report} `, "utf8");
    assert.equal(verifyBundleFile(a.bundlePath).ok, false);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("Mocked live verification passes all 5 contracts and CLI verify-bundle exits non-zero on 1-byte tamper", async () => {
  const dir = mkdtempSync(join(tmpdir(), "qvitrn-migrate-live-"));
  try {
    const byAddress = new Map(MIGRATION_CONTRACTS.map((c) => [c.address, c]));
    const mockFetch = async (_url, init) => {
      const { variables } = JSON.parse(init.body);
      const spec = byAddress.get(variables.a);
      return {
        ok: true,
        status: 200,
        json: async () => ({
          data: {
            contract: {
              address: spec.address,
              state: Buffer.from(`state-${spec.id}`).toString("hex"),
              maintenanceAuthority: {
                threshold: spec.expectedAuthority.threshold,
                counter: spec.expectedAuthority.minCounter,
                committee: Array.from({ length: spec.expectedAuthority.committeeLength }, () => ({ kind: "Ed25519" })),
              },
            },
          },
        }),
      };
    };

    const live = await runVerifyLive({ fetchImpl: mockFetch, outDir: dir, verifiedAtUtc: "2026-01-01T00:00:00.000Z" });
    runVerifyMigration({ outDir: dir });
    const summary = verifyOutputDirectory(dir);
    assert.equal(summary.ok, true);
    assert.equal(summary.bundlesChecked, 2);
    assert.equal(live.bundle.contracts.length, 5);

    const raw = readFileSync(live.bundlePath, "utf8");
    writeFileSync(live.bundlePath, raw.replace('"pass"', '"pasS"'), "utf8");
    const cli = spawnSync(process.execPath, [resolve(REPO_ROOT, "verify-bundle.mjs"), live.bundlePath], {
      encoding: "utf8",
    });
    assert.notEqual(cli.status, 0);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("Zero secret, banned-attribution, cross-repo import, or diary-date leakage", () => {
  const files = [];
  function walk(d) {
    for (const ent of readdirSync(d, { withFileTypes: true })) {
      if (["output", "node_modules", ".git", "evidence"].includes(ent.name)) continue;
      const full = join(d, ent.name);
      if (ent.isDirectory()) walk(full);
      else if (/\.(?:mjs|json|md)$/.test(ent.name)) files.push(full);
    }
  }
  walk(REPO_ROOT);

  const secretPat = /(?:wallet_seed|mnemonic|passphrase|private[_ -]?key|preimage)\s*[:=]\s*["'][0-9a-fA-F]{32,}/;
  const bannedBrand = new RegExp("\\b" + "gr" + "ok\\b", "i");
  const diaryDate = /\b(?:1[0-9]|2[0-9])\s+(?:Dec|December)\b/i;

  for (const f of files) {
    if (f.endsWith(".test.mjs")) continue;
    const text = readFileSync(f, "utf8");
    assert.equal(secretPat.test(text), false, `Secret pattern in ${f}`);
    assert.equal(bannedBrand.test(text), false, `Disallowed attribution in ${f}`);
    assert.equal(diaryDate.test(text), false, `Diary date in ${f}`);
    assert.equal(/qvitrn-agility|qvitrn-custody|pq-compliance-tool|treasury-continuity-tool|pilot-kit/.test(text), false, `Cross-repo reference in ${f}`);
  }
});
