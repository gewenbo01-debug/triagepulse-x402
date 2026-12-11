#!/usr/bin/env node
/**
 * TriagePulse x402 CLI & local stdio MCP server.
 * Usage:
 *   npx -y github:gewenbo01-debug/triagepulse-x402 --stdio
 *   npx -y github:gewenbo01-debug/triagepulse-x402 --preset saas-launch-chaos
 *   npx -y github:gewenbo01-debug/triagepulse-x402 --github owner/repo
 *   npx -y github:gewenbo01-debug/triagepulse-x402 --raw "Stripe 500 on checkout"
 */

import readline from "node:readline";
import { handleMcpRequest } from "../src/mcp.js";
import { fetchGitHubRepoFeedback, triageFeedbackPayload } from "../src/triageEngine.js";

const args = process.argv.slice(2);

function getFlag(name) {
  const idx = args.indexOf(name);
  if (idx === -1) return null;
  return args[idx + 1] || "";
}

if (args.includes("--stdio")) {
  const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
  rl.on("line", async (line) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    try {
      const req = JSON.parse(trimmed);
      const out = await handleMcpRequest({
        body: req,
        headers: {},
        baseUrl: "https://triage.psyverse.fun",
      });
      if (req.id !== undefined) {
        process.stdout.write(`${JSON.stringify(out.body)}\n`);
      }
    } catch (err) {
      process.stdout.write(
        `${JSON.stringify({ jsonrpc: "2.0", id: null, error: { code: -32700, message: err.message } })}\n`
      );
    }
  });
} else if (getFlag("--github")) {
  const repo = getFlag("--github");
  const res = await fetchGitHubRepoFeedback(repo, { limit: Number(getFlag("--limit")) || 15 });
  console.log(JSON.stringify(res, null, 2));
} else if (getFlag("--raw")) {
  const rawText = getFlag("--raw");
  console.log(JSON.stringify(triageFeedbackPayload({ rawText }), null, 2));
} else {
  const preset = getFlag("--preset") || "saas-launch-chaos";
  console.log(JSON.stringify(triageFeedbackPayload({ preset }), null, 2));
}
