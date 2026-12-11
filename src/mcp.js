/**
 * Streamable HTTP & stdio MCP Server for TriagePulse x402.
 */

import { PRICING, SERVICE_ID, SERVICE_NAME, SERVICE_VERSION } from "./config.js";
import {
  PRESET_BATCHES,
  fetchGitHubRepoFeedback,
  triageFeedbackPayload,
} from "./triageEngine.js";
import { buildPaymentRequiredBody, extractPaymentHeader, verifyAndSettleX402 } from "./x402.js";

const TOOL_LIST = [
  {
    name: "triage_feedback_free_sample",
    description:
      "Run a free deterministic user-feedback clustering, deduplication, and RICE/P0-P3 prioritization pass on a built-in SaaS/DevTool/OSS preset.",
    annotations: {
      title: "Free Preset Feedback Auto-Triage",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        preset: {
          type: "string",
          enum: Object.keys(PRESET_BATCHES),
          description: "Built-in real-world user feedback batch preset",
        },
        productName: { type: "string", maxLength: 80, description: "Optional product name" },
      },
      required: ["preset"],
    },
  },
  {
    name: "cluster_custom_feedback",
    description:
      "Ingest custom raw feedback lines, CSV, or JSON feedback items; collapse semantic duplicates via Jaccard clustering; score Urgency, MRR at risk & RICE; and generate GitHub issue drafts + Slack digest.",
    annotations: {
      title: "Cluster & Score Custom User Feedback",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        rawText: { type: "string", maxLength: 30000, description: "Multi-line user feedback, CSV, or JSON array" },
        productName: { type: "string", maxLength: 80, description: "Optional product name" },
      },
      required: ["rawText"],
    },
  },
  {
    name: "triage_github_repo_issues",
    description:
      "Fetch open issues from a public GitHub owner/repo (SSRF-safe whitelist) and return clustered P0-P3 priorities, duplicate collapse rate, and engineering action plans.",
    annotations: {
      title: "Triage Public GitHub Repo Open Issues",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: false,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        githubRepo: { type: "string", maxLength: 120, description: "Public repo slug (e.g. vercel/next.js)" },
        limit: { type: "integer", minimum: 1, maximum: 30, description: "Max open issues to fetch (1-30)" },
      },
      required: ["githubRepo"],
    },
  },
  {
    name: "triage_feedback_paid",
    description:
      "Full deterministic feedback & GitHub issue auto-triage report with SHA-256 audit receipt, Slack Block Kit digest, and engineering tickets ($0.005 Base USDC via x402).",
    annotations: {
      title: "Paid Full Feedback & Issue Triage Receipt (x402)",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        preset: { type: "string", maxLength: 60, description: "Preset key when rawText/githubRepo omitted" },
        githubRepo: { type: "string", maxLength: 120, description: "Optional public GitHub owner/repo" },
        rawText: { type: "string", maxLength: 30000, description: "Raw feedback dump, CSV, or JSON" },
        productName: { type: "string", maxLength: 80, description: "Optional product name" },
      },
    },
  },
];

function jsonRpcResult(id, result) {
  return { jsonrpc: "2.0", id: id ?? null, result };
}

function jsonRpcError(id, code, message, data = undefined) {
  const error = { code, message };
  if (data !== undefined) error.data = data;
  return { jsonrpc: "2.0", id: id ?? null, error };
}

async function resolveTriageExecution(args) {
  if (args.githubRepo) {
    return fetchGitHubRepoFeedback(args.githubRepo, { limit: args.limit || 20 });
  }
  return triageFeedbackPayload({
    preset: args.preset || (!args.rawText ? "saas-launch-chaos" : ""),
    rawText: args.rawText || "",
    productName: args.productName || "",
  });
}

export async function handleMcpRequest({ body, headers = {}, baseUrl }) {
  if (!body || typeof body !== "object") {
    return { status: 400, body: jsonRpcError(null, -32600, "Invalid JSON-RPC request") };
  }

  const { id, method, params = {} } = body;

  if (method === "initialize") {
    return {
      status: 200,
      body: jsonRpcResult(id, {
        protocolVersion: "2024-11-05",
        capabilities: { tools: {} },
        serverInfo: { name: SERVICE_ID, title: SERVICE_NAME, version: SERVICE_VERSION },
      }),
    };
  }

  if (method === "notifications/initialized" || method === "ping") {
    return { status: 200, body: jsonRpcResult(id, {}) };
  }

  if (method === "tools/list") {
    return { status: 200, body: jsonRpcResult(id, { tools: TOOL_LIST }) };
  }

  if (method === "tools/call") {
    const toolName = params.name;
    const args = params.arguments || {};

    if (toolName === "triage_feedback_free_sample" || toolName === "cluster_custom_feedback") {
      try {
        const result = triageFeedbackPayload({
          preset: args.preset || "",
          rawText: args.rawText || "",
          productName: args.productName || "",
        });
        return {
          status: 200,
          body: jsonRpcResult(id, {
            content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
            structuredContent: result,
          }),
        };
      } catch (err) {
        return {
          status: 200,
          body: jsonRpcResult(id, {
            isError: true,
            content: [{ type: "text", text: err.message }],
          }),
        };
      }
    }

    if (toolName === "triage_github_repo_issues") {
      try {
        const result = await fetchGitHubRepoFeedback(args.githubRepo, { limit: args.limit || 20 });
        return {
          status: 200,
          body: jsonRpcResult(id, {
            content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
            structuredContent: result,
          }),
        };
      } catch (err) {
        return {
          status: 200,
          body: jsonRpcResult(id, {
            isError: true,
            content: [{ type: "text", text: err.message }],
          }),
        };
      }
    }

    if (toolName === "triage_feedback_paid") {
      const resourceUrl = `${baseUrl}/api/triage-feedback`;
      const description =
        "Full deterministic user feedback & GitHub issue auto-triage with SHA-256 receipt ($0.005 Base USDC)";
      let paymentPayload = null;
      try {
        paymentPayload = extractPaymentHeader(headers, params._meta);
      } catch (err) {
        return {
          status: 200,
          body: jsonRpcResult(id, {
            isError: true,
            content: [{ type: "text", text: `Malformed payment payload: ${err.message}` }],
          }),
        };
      }

      if (!paymentPayload) {
        const x402Body = buildPaymentRequiredBody({
          amountAtomic: PRICING.triageFeedbackAtomic,
          resourceUrl,
          description,
        });
        return {
          status: 200,
          body: jsonRpcResult(id, {
            isError: true,
            content: [{ type: "text", text: JSON.stringify(x402Body, null, 2) }],
            structuredContent: x402Body,
          }),
        };
      }

      const settled = await verifyAndSettleX402({
        paymentPayload,
        amountAtomic: PRICING.triageFeedbackAtomic,
        resourceUrl,
        description,
        preVerifyFn: () => resolveTriageExecution(args),
      });

      if (!settled.ok) {
        return {
          status: 200,
          body: jsonRpcResult(id, {
            isError: true,
            content: [{ type: "text", text: settled.reason }],
          }),
        };
      }

      const finalResult = {
        ...settled.preResult,
        x402Settlement: {
          paidUsd: "0.005",
          payer: settled.payer,
          transaction: settled.settlement?.transaction || null,
        },
      };
      return {
        status: 200,
        body: jsonRpcResult(id, {
          content: [{ type: "text", text: JSON.stringify(finalResult, null, 2) }],
          structuredContent: finalResult,
        }),
      };
    }

    return { status: 200, body: jsonRpcError(id, -32601, `Unknown tool: ${toolName}`) };
  }

  return { status: 200, body: jsonRpcError(id, -32601, `Method not found: ${method}`) };
}
