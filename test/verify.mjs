import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PAY_TO_ADDRESS } from "../src/config.js";
import { routeRequest } from "../src/router.js";
import { fetchGitHubRepoFeedback, triageFeedbackPayload } from "../src/triageEngine.js";
import {
  buildSampleZipBuffer,
  buildZipBuffer,
  getKitManifest,
  parseMatchedStablecoinTransfer,
  signKitToken,
  verifyKitToken,
} from "../src/txVerifier.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CLI_PATH = path.resolve(__dirname, "../bin/cli.mjs");

// 1. Engine preset clustering & deduplication
{
  const out = triageFeedbackPayload({ preset: "saas-launch-chaos" });
  assert.equal(out.ok, true);
  assert.equal(out.grade, "A");
  assert.equal(out.summary.rawFeedbackCount, 8);
  assert.ok(out.summary.uniqueClusterCount < out.summary.rawFeedbackCount, "Should collapse duplicates");
  assert.ok(out.summary.p0Count >= 1, "Should surface P0 security/billing issues");
  assert.ok(out.auditReceipt.startsWith("sha256-"));
  assert.equal(out.clusters[0].priority, "P0_CRITICAL");
}

// 2. CSV & rawText parsing
{
  const csv = `text,source,author,mrr\n"Stripe checkout fails 500",Email,a@b.io,299\n"Stripe checkout fails with 500 error",Discord,c,49\n"Add dark mode",Twitter,d,0`;
  const out = triageFeedbackPayload({ csvText: csv, productName: "TestApp" });
  assert.equal(out.summary.rawFeedbackCount, 3);
  assert.equal(out.summary.uniqueClusterCount, 2);
  assert.equal(out.clusters[0].voteCount, 2);
  assert.equal(out.clusters[0].combinedMrrUsd, 348);
}

// 3. SSRF-safe GitHub repo validation & mocked live fetch
{
  await assert.rejects(() => fetchGitHubRepoFeedback("http://169.254.169.254/latest/meta-data"), /Invalid githubRepo/);
  const mockFetch = async () => ({
    ok: true,
    status: 200,
    json: async () => [
      { number: 1, title: "Checkout 500 error on upgrade", body: "Fails with Stripe error", user: { login: "alice" }, reactions: { total_count: 4 }, html_url: "https://github.com/acme/app/issues/1" },
      { number: 2, title: "Add dark mode toggle", body: "Would love dark mode", user: { login: "bob" }, reactions: { total_count: 1 }, html_url: "https://github.com/acme/app/issues/2" },
    ],
  });
  const ghOut = await fetchGitHubRepoFeedback("acme/app", { fetchImpl: mockFetch });
  assert.equal(ghOut.sourceRepo, "acme/app");
  assert.equal(ghOut.summary.rawFeedbackCount, 2);
}

// 4. ZIP builders & 5-chain USDC/USDT token verification
{
  const sampleZip = buildSampleZipBuffer();
  assert.equal(sampleZip.slice(0, 2).toString(), "PK");
  const proZip = buildZipBuffer();
  assert.equal(proZip.slice(0, 2).toString(), "PK");
  const manifest = getKitManifest();
  assert.equal(manifest.fileCount, 8);

  const token = signKitToken({ txHash: "0x" + "a".repeat(64), chain: "arbitrum", token: "USDT", amountUsd: 29 });
  const claims = verifyKitToken(token);
  assert.equal(claims.sku, "TRIAGEPULSE-PRO");
  assert.equal(claims.chain, "arbitrum");

  const receipt = {
    status: "0x1",
    transactionHash: "0x" + "b".repeat(64),
    logs: [
      {
        address: "0xFd086bC7CD5C481DCC9C85ebE478A1C0b69FCbb9", // Arbitrum USDT
        topics: [
          "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef",
          "0x" + "0".repeat(64),
          "0x" + "0".repeat(24) + PAY_TO_ADDRESS.slice(2).toLowerCase(),
        ],
        data: "0x" + (29_000_000n).toString(16).padStart(64, "0"),
      },
    ],
  };
  const matched = parseMatchedStablecoinTransfer({ receipt, chainKey: "arbitrum" });
  assert.equal(matched.token, "USDT");
  assert.equal(matched.amountUsd, 29);
}

// 5. HTTP router & x402-first + MCP tests
{
  const server = http.createServer((req, res) => routeRequest(req, res));
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const port = server.address().port;
  const base = `http://127.0.0.1:${port}`;

  try {
    const home = await fetch(`${base}/`);
    assert.equal(home.status, 200);
    const homeHtml = await home.text();
    assert.ok(homeHtml.includes("dashboard.psyverse.fun/tracker.js"));

    const headHome = await fetch(`${base}/`, { method: "HEAD" });
    assert.equal(headHome.status, 200);

    const paid = await fetch(`${base}/api/triage-feedback`);
    assert.equal(paid.status, 402);
    assert.ok(paid.headers.get("payment-required"));
    const paidJson = await paid.json();
    assert.equal(paidJson.x402Version, 2);
    assert.equal(paidJson.accepts[0].amount, "5000");

    const sampleZipRes = await fetch(`${base}/api/sample-kit`);
    assert.equal(sampleZipRes.status, 200);
    assert.equal(sampleZipRes.headers.get("content-type"), "application/zip");

    const mcpList = await fetch(`${base}/mcp`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list", params: {} }),
    });
    assert.equal(mcpList.status, 200);
    const mcpJson = await mcpList.json();
    assert.equal(mcpJson.result.tools.length, 4);
    assert.ok(mcpJson.result.tools.every((t) => t.annotations?.readOnlyHint === true));
  } finally {
    server.close();
  }
}

// 6. stdio MCP round-trip
{
  const child = spawn("node", [CLI_PATH, "--stdio"], { stdio: ["pipe", "pipe", "pipe"] });
  const reqLine = JSON.stringify({ jsonrpc: "2.0", id: 42, method: "tools/list", params: {} }) + "\n";
  child.stdin.write(reqLine);
  child.stdin.end();
  const out = await new Promise((resolve, reject) => {
    let buf = "";
    child.stdout.on("data", (d) => (buf += d.toString()));
    child.on("close", (code) => (code === 0 ? resolve(buf) : reject(new Error(`CLI exited ${code}`))));
  });
  const parsed = JSON.parse(out.trim().split("\n")[0]);
  assert.equal(parsed.id, 42);
  assert.equal(parsed.result.tools.length, 4);
}

console.log("ALL TRIAGEPULSE TESTS PASSED (6/6)");
