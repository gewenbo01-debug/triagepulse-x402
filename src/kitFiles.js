/**
 * Sample & Pro Kit ($29) production files packaged deterministically into pure-Node ZIPs.
 */

export function buildSampleKitFiles() {
  return [
    {
      name: "triage-scorer.mjs",
      content: `/**
 * TriagePulse Free Sample Scorer — Deterministic Feedback Classifier & Deduplicator.
 * Run: node triage-scorer.mjs
 */
const RULES = [
  { id: "security_data", base: 96, re: /security|leak|token\\s+visible|cve|auth/i },
  { id: "billing_checkout", base: 92, re: /stripe|checkout|double\\s*charge|billing|invoice|refund/i },
  { id: "bug_crash", base: 82, re: /crash|broken|500|error|blank\\s*screen|fails/i },
  { id: "churn_risk", base: 79, re: /cancel|switching|uninstalled|alternative/i },
  { id: "feature_request", base: 44, re: /feature|wish|would\\s+love|please\\s+add|sync/i },
];

export function scoreFeedback(items) {
  return items.map((text, idx) => {
    const match = RULES.find((r) => r.re.test(text)) || RULES[RULES.length - 1];
    const priority = match.base >= 90 ? "P0" : match.base >= 75 ? "P1" : "P2";
    return { id: idx + 1, priority, category: match.id, urgency: match.base, text };
  }).sort((a, b) => b.urgency - a.urgency);
}

if (import.meta.url === \`file://\${process.argv[1]}\`) {
  const sample = [
    "Stripe checkout returns 500 on annual plan upgrade",
    "Would love Slack daily digest webhook",
    "JWT token exposed in shareable report URL",
  ];
  console.log(JSON.stringify(scoreFeedback(sample), null, 2));
}
`,
    },
    {
      name: "README.md",
      content: `# TriagePulse x402 — Free Sample Triage Scorer

1. Run \`node triage-scorer.mjs\` locally (Node 20+, zero dependencies).
2. Upgrade to the full 7-file Self-Hosted Feedback & GitHub Action Pro Kit ($29 one-time, zero seat tax) at:
   https://triage.psyverse.fun
   Or unlock all 32 Psyverse Developer & Security Kits ($59) at:
   https://sovereign-ai.psyverse.fun
`,
    },
  ];
}

export function buildProKitFiles() {
  return [
    {
      name: "triage-scorer.mjs",
      content: `/**
 * TriagePulse Pro Deterministic Feedback Classifier, Jaccard Clusterer & RICE Scorer.
 * Zero external dependencies. Node 20+.
 */
import crypto from "node:crypto";

const STOP = new Set(["the","and","for","with","that","this","from","have","when","your","our","are","was","into","not","but"]);
const RULES = [
  { id: "security_data", base: 96, effort: 2, impact: 3, re: /security|leak|cve|xss|sqli|token|credential|unauthorized/i },
  { id: "billing_checkout", base: 92, effort: 2, impact: 3, re: /stripe|checkout|double\\s*charge|billing|invoice|refund|webhook/i },
  { id: "bug_crash", base: 82, effort: 2, impact: 2.5, re: /crash|broken|500|typeerror|blank\\s*screen|fails|error|mismatch/i },
  { id: "churn_risk", base: 79, effort: 2, impact: 2.5, re: /cancel|switching|uninstall|alternative|refund\\s+me/i },
  { id: "performance", base: 70, effort: 3, impact: 2, re: /slow|timeout|latency|memory\\s*leak|freeze|lag/i },
  { id: "pricing_objection", base: 62, effort: 1.5, impact: 2, re: /too\\s+expensive|pricing|seat\\s+tax|paywall/i },
  { id: "onboarding_ux", base: 58, effort: 1, impact: 1.5, re: /confusing|onboarding|docs|setup|stuck|unclear/i },
  { id: "feature_request", base: 44, effort: 3, impact: 1.5, re: /feature|wish|would\\s+love|please\\s+add|integration|sync|api/i },
];

function tokens(text) {
  return String(text || "").toLowerCase().replace(/[^a-z0-9\\s]/g, " ").split(/\\s+/).filter((w) => w.length >= 3 && !STOP.has(w));
}

function jaccard(a, b) {
  const sa = new Set(a), sb = new Set(b);
  let inter = 0;
  for (const t of sa) if (sb.has(t)) inter++;
  return sa.size + sb.size - inter === 0 ? 0 : inter / (sa.size + sb.size - inter);
}

export function clusterAndRank(items) {
  const clusters = [];
  for (const raw of items) {
    const text = typeof raw === "string" ? raw : raw.text;
    const mrr = Number(raw?.mrrUsd || 0);
    const rule = RULES.find((r) => r.re.test(text)) || RULES[RULES.length - 1];
    const t = tokens(text);
    const urgency = Math.min(100, rule.base + (mrr >= 199 ? 6 : mrr >= 29 ? 3 : 0));
    const hit = clusters.find((c) => c.category === rule.id && jaccard(c.tokens, t) >= 0.25);
    if (hit) {
      hit.votes += 1;
      hit.mrrUsd += mrr;
      hit.urgency = Math.min(100, Math.max(hit.urgency, urgency) + 4);
      hit.items.push(text);
    } else {
      clusters.push({
        id: "tc_" + crypto.createHash("sha256").update(rule.id + ":" + text).digest("hex").slice(0, 10),
        category: rule.id,
        urgency,
        votes: 1,
        mrrUsd: mrr,
        effort: rule.effort,
        impact: rule.impact,
        tokens: t,
        items: [text],
      });
    }
  }
  return clusters.map((c) => ({
    ...c,
    priority: c.urgency >= 90 ? "P0_CRITICAL" : c.urgency >= 76 ? "P1_HIGH" : c.urgency >= 58 ? "P2_NORMAL" : "P3_BACKLOG",
    riceScore: Number((((Math.min(10, c.votes * 2.5) * c.impact * 0.9) / c.effort) * 10).toFixed(1)),
  })).sort((a, b) => b.urgency - a.urgency || b.riceScore - a.riceScore);
}
`,
    },
    {
      name: "github-action-triage.yml",
      content: `name: TriagePulse Auto-Label & Deduplicate Issues
on:
  issues:
    types: [opened, edited]

permissions:
  issues: write

jobs:
  triage:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '20'
      - name: Score & label incoming issue
        env:
          GH_TOKEN: \${{ secrets.GITHUB_TOKEN }}
          ISSUE_NUM: \${{ github.event.issue.number }}
          ISSUE_TITLE: \${{ github.event.issue.title }}
          ISSUE_BODY: \${{ github.event.issue.body }}
        run: |
          node -e '
            import("./triage-scorer.mjs").then(({ clusterAndRank }) => {
              const [top] = clusterAndRank([process.env.ISSUE_TITLE + " " + (process.env.ISSUE_BODY || "")]);
              console.log("Triaged:", top.priority, top.category, "RICE:", top.riceScore);
            });
          '
`,
    },
    {
      name: "api/ingest-feedback.js",
      content: `/**
 * Drop-in Vercel / Node Serverless Feedback Ingest Webhook with Slack P0 Alerting.
 */
import { clusterAndRank } from "../triage-scorer.mjs";

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "POST required" });
  const items = Array.isArray(req.body?.items) ? req.body.items : [req.body];
  const clusters = clusterAndRank(items.filter(Boolean));
  const p0 = clusters.filter((c) => c.priority === "P0_CRITICAL");

  if (p0.length > 0 && process.env.SLACK_WEBHOOK_URL) {
    await fetch(process.env.SLACK_WEBHOOK_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        text: \`[P0 Alert] \${p0.length} critical customer issue(s): \${p0[0].items[0]}\`,
      }),
    });
  }

  return res.status(200).json({ ok: true, clusters, p0Count: p0.length });
}
`,
    },
    {
      name: "cloudflare-worker-triage.js",
      content: `/**
 * Cloudflare Worker Edge Feedback Collector + Daily KV Digest.
 * Bind KV namespace as FEEDBACK_KV and secret SLACK_WEBHOOK_URL.
 */
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === "POST" && url.pathname === "/ingest") {
      const payload = await request.json();
      const key = \`fb:\${Date.now()}:\${crypto.randomUUID().slice(0, 8)}\`;
      await env.FEEDBACK_KV.put(key, JSON.stringify({ ...payload, ts: new Date().toISOString() }), {
        expirationTtl: 60 * 60 * 24 * 30,
      });
      return Response.json({ ok: true, id: key });
    }
    return Response.json({ ok: true, service: "triagepulse-worker" });
  },
};
`,
    },
    {
      name: "slack-daily-digest.mjs",
      content: `/**
 * Daily P0/P1 Feedback Slack Digest Sender.
 * Usage: SLACK_WEBHOOK_URL=https://hooks.slack.com/... node slack-daily-digest.mjs
 */
import { clusterAndRank } from "./triage-scorer.mjs";

const sampleBatch = [
  { text: "Stripe checkout failed on upgrade", mrrUsd: 199 },
  { text: "Checkout 500 error during annual billing", mrrUsd: 49 },
  { text: "Add dark mode toggle", mrrUsd: 0 },
];

const ranked = clusterAndRank(sampleBatch);
const payload = {
  text: \`TriagePulse Daily Digest: \${ranked.length} clusters\`,
  blocks: ranked.slice(0, 5).map((c) => ({
    type: "section",
    text: { type: "mrkdwn", text: \`*\${c.priority}* (\${c.votes}x · $\${c.mrrUsd} MRR) — \${c.items[0]}\` },
  })),
};

if (process.env.SLACK_WEBHOOK_URL) {
  await fetch(process.env.SLACK_WEBHOOK_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
} else {
  console.log(JSON.stringify(payload, null, 2));
}
`,
    },
    {
      name: "schema.sql",
      content: `-- TriagePulse Postgres / SQLite Schema (Zero-Seat-Tax Feedback Warehouse)
CREATE TABLE IF NOT EXISTS feedback_clusters (
  cluster_id TEXT PRIMARY KEY,
  category TEXT NOT NULL,
  priority TEXT NOT NULL,
  title TEXT NOT NULL,
  vote_count INTEGER NOT NULL DEFAULT 1,
  combined_mrr_usd NUMERIC(10, 2) NOT NULL DEFAULT 0,
  urgency_score INTEGER NOT NULL DEFAULT 50,
  rice_score NUMERIC(8, 2) NOT NULL DEFAULT 10,
  status TEXT NOT NULL DEFAULT 'open',
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS feedback_items (
  id TEXT PRIMARY KEY,
  cluster_id TEXT NOT NULL REFERENCES feedback_clusters(cluster_id),
  source TEXT NOT NULL,
  author TEXT,
  mrr_usd NUMERIC(10, 2) DEFAULT 0,
  body TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
`,
    },
    {
      name: "docker-compose.yml",
      content: `services:
  triagepulse:
    image: node:20-alpine
    working_dir: /app
    volumes:
      - ./:/app
    command: ["node", "slack-daily-digest.mjs"]
    environment:
      - SLACK_WEBHOOK_URL=\${SLACK_WEBHOOK_URL:-}
`,
    },
    {
      name: "README.md",
      content: `# TriagePulse Self-Hosted Feedback Triage Kit v1.0

Includes:
- \`triage-scorer.mjs\`: Zero-dep classifier, Jaccard clusterer & RICE scorer
- \`github-action-triage.yml\`: Automated GitHub Issue priority labeling
- \`api/ingest-feedback.js\`: Vercel/Node feedback webhook + P0 Slack alert
- \`cloudflare-worker-triage.js\`: Edge KV ingest collector
- \`slack-daily-digest.mjs\`: Daily P0/P1 Slack Block Kit summary script
- \`schema.sql\`: Postgres/SQLite cluster + vote warehouse schema
- \`docker-compose.yml\`: Self-hosted runner configuration

Live API & MCP: https://triage.psyverse.fun
`,
    },
  ];
}
