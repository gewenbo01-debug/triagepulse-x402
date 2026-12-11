/**
 * Core configuration for TriagePulse x402.
 */

export const SERVICE_ID = "triagepulse-x402";
export const SERVICE_NAME = "TriagePulse x402";
export const SERVICE_VERSION = "1.0.0";
export const CANONICAL_URL = "https://triage.psyverse.fun";
export const GITHUB_REPO_URL = "https://github.com/gewenbo01-debug/triagepulse-x402";
export const GLAMA_CONNECTOR_URL =
  "https://glama.ai/mcp/connectors/io.github.gewenbo01-debug/triagepulse-x402";
export const GLAMA_BADGE_URL =
  "https://glama.ai/mcp/connectors/io.github.gewenbo01-debug/triagepulse-x402/badges/score.svg";
export const HUB_URL = "https://sovereign-ai.psyverse.fun";

export const PAY_TO_ADDRESS = "0x240C74A953Fc04Fe8cD713c68b53e94d9b449F8C";
export const BASE_USDC_ADDRESS = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913";
export const FACILITATOR_URL =
  process.env.X402_FACILITATOR_URL || "https://facilitator.payai.network";
export const PAYMENT_PORTAL = "https://psyverse.fun/payment";
export const PAYPAL_URL = "https://paypal.me/gewenbo888/29";

export const LICENSE_SIGNING_SECRET =
  process.env.TRIAGEPULSE_LICENSE_SECRET || "triagepulse-x402-feedback-secret-2026";

export const PRICING = {
  triageFeedbackAtomic: "5000", // $0.005 USDC on Base
  proKitUsd: 29,
  proKitAtomic: 29_000_000,
};

export const EVM_PAYMENT_CHAINS = {
  base: {
    name: "Base Mainnet",
    chainId: 8453,
    rpcUrl: "https://mainnet.base.org",
    tokens: {
      USDC: { address: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913", decimals: 6 },
    },
    explorer: "https://basescan.org/tx/",
  },
  arbitrum: {
    name: "Arbitrum One",
    chainId: 42161,
    rpcUrl: "https://arb1.arbitrum.io/rpc",
    tokens: {
      USDC: { address: "0xaf88d065e77c8cC2239327C5EDb3A432268e5831", decimals: 6 },
      USDT: { address: "0xFd086bC7CD5C481DCC9C85ebE478A1C0b69FCbb9", decimals: 6 },
    },
    explorer: "https://arbiscan.io/tx/",
  },
  polygon: {
    name: "Polygon PoS",
    chainId: 137,
    rpcUrl: "https://polygon-bor-rpc.publicnode.com",
    tokens: {
      USDC: { address: "0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359", decimals: 6 },
      USDT: { address: "0xc2132D05D31c914a87C6611C10748AEb04B58e8F", decimals: 6 },
    },
    explorer: "https://polygonscan.com/tx/",
  },
  ethereum: {
    name: "Ethereum Mainnet",
    chainId: 1,
    rpcUrl: "https://ethereum-rpc.publicnode.com",
    tokens: {
      USDC: { address: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48", decimals: 6 },
      USDT: { address: "0xdAC17F958D2ee523a2206206994597C13D831ec7", decimals: 6 },
    },
    explorer: "https://etherscan.io/tx/",
  },
  optimism: {
    name: "Optimism",
    chainId: 10,
    rpcUrl: "https://mainnet.optimism.io",
    tokens: {
      USDC: { address: "0x0b2C639c533813f4Aa9D7837CAf62653d097Ff85", decimals: 6 },
      USDT: { address: "0x94b008aA00579c1307B0EF2c499aD98a8ce58e58", decimals: 6 },
    },
    explorer: "https://optimistic.etherscan.io/tx/",
  },
};

export const TRIAGE_GUIDES = [
  {
    slug: "canny-alternative-indie-saas",
    title: "Zero-Seat-Tax Canny Alternative for Indie SaaS & DevTools",
    description:
      "Replace $79–$399/month feedback portals with deterministic clustering, RICE scoring, and a self-hosted Slack/GitHub triage kit.",
    keyword: "canny alternative indie saas",
    faqQ: "Why do indie founders outgrow $79/month feedback boards?",
    faqA: "Public voting boards turn into wishlist graveyards while real churn signals stay buried in support emails, HN comments, and GitHub issues. Deterministic triage merges all channels into ranked P0-P2 tasks without seat taxes.",
    bodyParagraphs: [
      "Paying $79 to $399 per month just to let users click an upvote button misses the actual fire: checkout failures, silent onboarding drop-offs, and duplicate bug reports arriving across email, Discord, and GitHub.",
      "TriagePulse x402 ingests raw CSV, JSON, plain text, or live public GitHub issues, collapses semantic duplicates, weights revenue/churn risk, and outputs ready-to-ship engineering tickets.",
    ],
  },
  {
    slug: "automate-github-issue-triage",
    title: "How to Automate GitHub Issue Deduplication & P0-P2 Labeling",
    description:
      "Stop spending 4 hours a week reading duplicate bug reports. Cluster open GitHub issues by token similarity and urgency automatically.",
    keyword: "automate github issue triage",
    faqQ: "Can GitHub issue triage work without sending private data to expensive LLM APIs?",
    faqA: "Yes. Jaccard token-shingle similarity plus deterministic urgency/revenue rules clusters duplicate issues in milliseconds with zero per-token LLM cost.",
    bodyParagraphs: [
      "Popular open-source repos and fast-moving SaaS tools accumulate dozens of overlapping issues where 5 users describe the exact same OAuth redirect or webhook timeout in different words.",
      "Run TriagePulse against any public owner/repo (via web, CLI, or GitHub Actions) to merge duplicates, surface P0 blockers, and draft maintainer replies instantly.",
    ],
  },
  {
    slug: "customer-feedback-rice-scoring",
    title: "Deterministic RICE & Churn-Weighted Feedback Prioritization",
    description:
      "Score scattered user feedback by Urgency, MRR at risk, Churn intent, and RICE ratio instead of loudest-voice bias.",
    keyword: "customer feedback rice scoring",
    faqQ: "How should early-stage teams weight feature requests vs billing bugs?",
    faqA: "Anchor priority to revenue risk and churn signals first: security and checkout failures default to P0/P1 while low-urgency feature requests cluster by unique user votes and RICE score.",
    bodyParagraphs: [
      "The loudest user on Twitter rarely represents your paying cohort. Weighting feedback by explicit MRR/plan tags, billing failure keywords, and cancellation phrases keeps engineering focused on retention.",
      "TriagePulse outputs an auditable RICE breakdown and SHA-256 triage receipt for every batch so founders and product agents share one objective backlog.",
    ],
  },
  {
    slug: "self-hosted-feedback-slack-digest",
    title: "Build a Self-Hosted Feedback Collector with Daily P0 Slack Digests",
    description:
      "Deploy a private feedback webhook on Cloudflare Workers, Vercel, or Docker Compose that clusters requests and posts daily Slack summaries.",
    keyword: "self hosted feedback collector",
    faqQ: "What comes inside a self-hosted feedback triage stack?",
    faqA: "A lightweight HTTP ingest endpoint, SQLite/Postgres schema for clusters and vote counts, a deterministic scorer, GitHub Action auto-labeler, and a Slack Block Kit daily digest script.",
    bodyParagraphs: [
      "Instead of locking customer feedback inside a third-party SaaS database, own a 7-file collector that drops straight into your existing Vercel or Cloudflare Workers setup.",
      "Our $29 Self-Hosted Feedback Triage Kit ships all 7 production templates—including GitHub Actions workflow, Edge KV collector, Postgres/SQLite schema, and Slack Block Kit digest.",
    ],
  },
  {
    slug: "mcp-agent-backlog-triage-x402",
    title: "Connect Claude Code & Cursor to Automated Feedback Triage via MCP",
    description:
      "Let AI coding agents pull live GitHub issues, collapse duplicates, and rank P0 fixes via Streamable HTTP MCP or $0.005 x402 calls.",
    keyword: "mcp agent issue triage",
    faqQ: "How can an AI coding agent prioritize what bug to fix next?",
    faqA: "Connect your agent to https://triage.psyverse.fun/mcp or call /api/triage-feedback ($0.005 Base USDC via x402) to receive ranked clusters, GitHub issue drafts, and customer reply templates.",
    bodyParagraphs: [
      "Before an AI coding agent writes a patch, it needs a ranked, deduplicated spec rather than 40 raw user complaints.",
      "TriagePulse exposes 4 read-only annotated MCP tools and a Base USDC x402 endpoint so autonomous workflows can convert raw feedback dumps into deterministic sprint queues.",
    ],
  },
];
