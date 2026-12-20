import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { runBuildWeb } from "../build-web.mjs";

test("build-web generates clean standalone docs/index.html and docs/evidence.json without secret inputs or banned phrases", () => {
  const dir = mkdtempSync(join(tmpdir(), "qvitrn-migrate-web-"));
  try {
    const res = runBuildWeb({ docsDir: dir });
    const html = readFileSync(res.htmlPath, "utf8");
    const json = JSON.parse(readFileSync(res.jsonPath, "utf8"));

    assert.equal(json.status, "pass");
    assert.equal(json.manifestSha256, res.manifestSha256);
    assert.ok(html.includes("Q-VITRN Migration Shield"));
    assert.ok(html.includes("d4f43d2419315eab704dae64872607ef491c5be633915bdf7d525c25854a3fb2"));
    assert.equal(/<input\b/i.test(html), false, "Read-only verifier must not contain input fields");
    assert.equal(new RegExp("\\b" + "gr" + "ok\\b", "i").test(html), false);
    assert.equal(/\b(?:1[0-9]|2[0-9])\s+(?:Dec|December)\b/i.test(html), false);
    assert.equal(/qvitrn-agility|qvitrn-custody/.test(html), false);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
