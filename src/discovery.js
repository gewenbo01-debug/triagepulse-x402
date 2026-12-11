/**
 * Machine-readable discovery documents for TriagePulse x402.
 */

import { PAY_TO_ADDRESS, PRICING, SERVICE_ID, SERVICE_NAME, SERVICE_VERSION, TRIAGE_GUIDES } from "./config.js";

export function buildX402Discovery(baseUrl) {
  return {
    version: 2,
    service: SERVICE_ID,
    name: SERVICE_NAME,
    network: "eip155:8453",
    payTo: PAY_TO_ADDRESS,
    resources: [`${baseUrl}/api/triage-feedback`],
    endpoints: [
      {
        path: "/api/triage-feedback",
        method: "GET",
        priceUsd: "0.005",
        amountAtomic: PRICING.triageFeedbackAtomic,
        description:
          "Deterministic user feedback & live GitHub issue clustering, RICE/churn scoring, P0-P3 issue drafts, Slack digest & SHA-256 audit receipt.",
      },
    ],
    freeEndpoints: [
      "/api/health",
      "/api/sample",
      "/api/sample-kit",
      "/api/triage",
      "/api/github-issues",
      "/api/kit-manifest",
      "/mcp",
    ],
  };
}

export function buildOpenApiSpec(baseUrl) {
  return {
    openapi: "3.1.0",
    info: {
      title: SERVICE_NAME,
      version: SERVICE_VERSION,
      description:
        "Canny $79/mo Alternative & Deterministic User Feedback / GitHub Issue Auto-Triage API (Clustering, RICE Priority, Slack Digest, Self-Hosted Collector Kit).",
      "x-guidance":
        "Use FREE GET /api/sample, POST /api/triage, or GET /api/github-issues?repo=owner/repo for instant clustering and RICE ranking. Use PAID GET/POST /api/triage-feedback ($0.005 Base USDC via x402) for agent-ready full P0-P3 triage with SHA-256 receipts.",
      contact: {
        name: "GeWenbo (gewenbo.eth)",
        url: "https://psyverse.fun/payment",
      },
    },
    servers: [{ url: baseUrl }],
    paths: {
      "/api/health": {
        get: { operationId: "healthCheck", summary: "Service health", security: [], responses: { 200: { description: "OK" } } },
      },
      "/api/sample": {
        get: {
          operationId: "sampleFeedbackTriage",
          summary: "Free deterministic sample feedback triage report",
          security: [],
          responses: { 200: { description: "Sample feedback triage report" } },
        },
      },
      "/api/triage": {
        get: {
          operationId: "triagePresetGet",
          summary: "Free deterministic preset feedback clustering & RICE ranking",
          security: [],
          parameters: [{ name: "preset", in: "query", required: false, schema: { type: "string" } }],
          responses: { 200: { description: "Triage result" } },
        },
        post: {
          operationId: "triageCustomFeedback",
          summary: "Free deterministic clustering & RICE ranking for raw text, CSV, or JSON feedback arrays",
          security: [],
          responses: { 200: { description: "Triage result" } },
        },
      },
      "/api/github-issues": {
        get: {
          operationId: "triageGitHubIssues",
          summary: "Fetch and triage open issues from any public GitHub owner/repo (SSRF-safe)",
          security: [],
          parameters: [
            { name: "repo", in: "query", required: true, schema: { type: "string" } },
            { name: "limit", in: "query", required: false, schema: { type: "integer" } },
          ],
          responses: { 200: { description: "Clustered GitHub issues with RICE and P0-P3 tags" } },
        },
      },
      "/api/triage-feedback": {
        get: {
          operationId: "triageFeedbackPaid",
          summary: "Full deterministic feedback & GitHub issue auto-triage with SHA-256 receipt ($0.005 Base USDC via x402)",
          "x-payment-info": {
            protocols: [{ x402: { network: "eip155:8453", asset: "USDC" } }],
            price: { mode: "fixed", amount: "0.005", currency: "USD" },
          },
          parameters: [
            { name: "preset", in: "query", required: false, schema: { type: "string" } },
            { name: "githubRepo", in: "query", required: false, schema: { type: "string" } },
            { name: "rawText", in: "query", required: false, schema: { type: "string" } },
          ],
          responses: {
            200: { description: "Clustered P0-P3 backlog, GitHub issue drafts, customer reply templates, Slack digest & SHA-256 receipt" },
            402: { description: "x402 Payment Required" },
          },
        },
      },
      "/api/verify-tx": {
        post: {
          operationId: "verifyProKitOrder",
          summary: "Verify 5-chain USDC/USDT txHash ($29+) and issue Self-Hosted Feedback Triage Kit ZIP download token",
          security: [],
          responses: { 200: { description: "Kit token issued" } },
        },
      },
    },
  };
}

export function buildMcpDiscovery(baseUrl) {
  return {
    mcpVersion: "2024-11-05",
    name: SERVICE_NAME,
    serverId: SERVICE_ID,
    version: SERVICE_VERSION,
    transport: "streamable-http",
    endpoint: `${baseUrl}/mcp`,
    openapi: `${baseUrl}/openapi.json`,
    x402: `${baseUrl}/.well-known/x402.json`,
    tools: [
      "triage_feedback_free_sample",
      "cluster_custom_feedback",
      "triage_github_repo_issues",
      "triage_feedback_paid",
    ],
  };
}

export function buildLlmsTxt(baseUrl) {
  return `# ${SERVICE_NAME}
> Canny $79/mo Alternative & Deterministic User Feedback / GitHub Issue Auto-Triage API (Semantic Clustering, RICE Priority, Slack Digest, Self-Hosted Collector Kit, Remote MCP & x402).

## Live URLs
- Studio UI: ${baseUrl}/
- Remote MCP (Streamable HTTP): ${baseUrl}/mcp
- x402 Discovery: ${baseUrl}/.well-known/x402.json
- OpenAPI 3.1: ${baseUrl}/openapi.json
- Free Sample Triage: ${baseUrl}/api/sample?preset=saas-launch-chaos
- Free Live GitHub Issues Triage: ${baseUrl}/api/github-issues?repo=gewenbo01-debug/triagepulse-x402
- Paid x402 Triage ($0.005 Base USDC): ${baseUrl}/api/triage-feedback?preset=saas-launch-chaos
- $29 Self-Hosted Feedback Triage Kit Manifest: ${baseUrl}/api/kit-manifest
- CLI / stdio MCP: npx -y github:gewenbo01-debug/triagepulse-x402 --stdio
- Payment Portal: https://psyverse.fun/payment

## Guides
${TRIAGE_GUIDES.map((g) => `- ${g.title}: ${baseUrl}/guides/${g.slug}`).join("\n")}
`;
}

export function buildSitemapXml(baseUrl) {
  const urls = [
    `${baseUrl}/`,
    `${baseUrl}/report?preset=saas-launch-chaos`,
    ...TRIAGE_GUIDES.map((g) => `${baseUrl}/guides/${g.slug}`),
  ];
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${u}</loc></url>`).join("\n")}
</urlset>`;
}

export function buildRobotsTxt(baseUrl) {
  return `User-agent: *\nAllow: /\n\nSitemap: ${baseUrl}/sitemap.xml\n`;
}
