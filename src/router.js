/**
 * Unified HTTP router for local Node server and Vercel serverless deployment.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PRICING, SERVICE_ID, SERVICE_VERSION, TRIAGE_GUIDES } from "./config.js";
import {
  buildLlmsTxt,
  buildMcpDiscovery,
  buildOpenApiSpec,
  buildRobotsTxt,
  buildSitemapXml,
  buildX402Discovery,
} from "./discovery.js";
import { handleMcpRequest } from "./mcp.js";
import { renderBadgeSvg, renderGuidePage, renderHomePage, renderReportPage } from "./pages.js";
import { fetchGitHubRepoFeedback, triageFeedbackPayload } from "./triageEngine.js";
import {
  buildSampleZipBuffer,
  buildZipBuffer,
  getKitManifest,
  verifyKitToken,
  verifyOnChainStablecoinOrder,
} from "./txVerifier.js";
import {
  buildPaymentRequiredBody,
  encodeBase64Json,
  extractPaymentHeader,
  verifyAndSettleX402,
} from "./x402.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ICON_PATH = path.resolve(__dirname, "../public/icon.svg");
const OG_IMAGE_PATH = path.resolve(__dirname, "../public/og.png");

function getBaseUrl(req) {
  const proto = req.headers["x-forwarded-proto"] || "https";
  const host = req.headers["x-forwarded-host"] || req.headers.host || "triage.psyverse.fun";
  return `${proto}://${host}`;
}

function send(res, status, contentType, body, extraHeaders = {}, isHead = false) {
  res.writeHead(status, {
    "Content-Type": contentType,
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS, HEAD",
    "Access-Control-Allow-Headers": "Content-Type, PAYMENT-SIGNATURE, X-PAYMENT, Authorization",
    "Access-Control-Expose-Headers": "PAYMENT-REQUIRED, PAYMENT-RESPONSE, X-PAYMENT-RESPONSE",
    ...extraHeaders,
  });
  res.end(isHead ? "" : body);
}

function sendJson(res, status, data, extraHeaders = {}, isHead = false) {
  send(res, status, "application/json; charset=utf-8", JSON.stringify(data, null, 2), extraHeaders, isHead);
}

async function readJsonBody(req) {
  if (req.body && typeof req.body === "object") return req.body;
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const raw = Buffer.concat(chunks).toString("utf8").trim();
  if (!raw) return {};
  return JSON.parse(raw);
}

export async function routeRequest(req, res) {
  const rawMethod = (req.method || "GET").toUpperCase();
  const isHead = rawMethod === "HEAD";
  const method = isHead ? "GET" : rawMethod;

  if (rawMethod === "OPTIONS") {
    return send(res, 204, "text/plain", "");
  }

  const baseUrl = getBaseUrl(req);
  const parsedUrl = new URL(req.url || "/", baseUrl);
  const pathname = parsedUrl.pathname;
  const query = Object.fromEntries(parsedUrl.searchParams.entries());

  if (pathname === "/" && method === "GET") {
    return send(res, 200, "text/html; charset=utf-8", renderHomePage(baseUrl), {}, isHead);
  }

  if (pathname === "/icon.svg" && method === "GET") {
    const svg = fs.existsSync(ICON_PATH)
      ? fs.readFileSync(ICON_PATH, "utf8")
      : '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#090d16"/></svg>';
    return send(res, 200, "image/svg+xml; charset=utf-8", svg, {}, isHead);
  }

  if (pathname === "/og.png" && method === "GET" && fs.existsSync(OG_IMAGE_PATH)) {
    return send(res, 200, "image/png", fs.readFileSync(OG_IMAGE_PATH), {}, isHead);
  }

  if (pathname.startsWith("/guides/") && method === "GET") {
    const slug = pathname.replace("/guides/", "").replace(/\/+$/, "");
    const guide = TRIAGE_GUIDES.find((g) => g.slug === slug);
    if (!guide) return sendJson(res, 404, { error: "Guide not found" }, {}, isHead);
    return send(res, 200, "text/html; charset=utf-8", renderGuidePage(guide), {}, isHead);
  }

  if (pathname === "/api/health" && method === "GET") {
    return sendJson(
      res,
      200,
      { ok: true, service: SERVICE_ID, version: SERVICE_VERSION, timestamp: new Date().toISOString() },
      {},
      isHead
    );
  }

  if ((pathname === "/.well-known/x402.json" || pathname === "/.well-known/x402") && method === "GET") {
    return sendJson(res, 200, buildX402Discovery(baseUrl), {}, isHead);
  }

  if (pathname === "/.well-known/mcp.json" && method === "GET") {
    return sendJson(res, 200, buildMcpDiscovery(baseUrl), {}, isHead);
  }

  if (pathname === "/openapi.json" && method === "GET") {
    return sendJson(res, 200, buildOpenApiSpec(baseUrl), {}, isHead);
  }

  if (pathname === "/llms.txt" && method === "GET") {
    return send(res, 200, "text/plain; charset=utf-8", buildLlmsTxt(baseUrl), {}, isHead);
  }

  if (pathname === "/sitemap.xml" && method === "GET") {
    return send(res, 200, "application/xml; charset=utf-8", buildSitemapXml(baseUrl), {}, isHead);
  }

  if (pathname === "/robots.txt" && method === "GET") {
    return send(res, 200, "text/plain; charset=utf-8", buildRobotsTxt(baseUrl), {}, isHead);
  }

  if (pathname === "/badge.svg" && method === "GET") {
    const preset = query.preset || "saas-launch-chaos";
    try {
      const report = triageFeedbackPayload({ preset });
      return send(
        res,
        200,
        "image/svg+xml; charset=utf-8",
        renderBadgeSvg({ grade: report.grade, score: report.triageReadinessScore, label: "triagepulse" }),
        { "Cache-Control": "public, max-age=300" },
        isHead
      );
    } catch {
      return send(res, 200, "image/svg+xml; charset=utf-8", renderBadgeSvg({ grade: "ERR", score: 0 }), {}, isHead);
    }
  }

  if (pathname === "/report" && method === "GET") {
    const preset = query.preset || "saas-launch-chaos";
    try {
      const report = triageFeedbackPayload({ preset });
      return send(res, 200, "text/html; charset=utf-8", renderReportPage(report, preset), {}, isHead);
    } catch (err) {
      return sendJson(res, 400, { error: err.message }, {}, isHead);
    }
  }

  if (pathname === "/api/kit-manifest" && method === "GET") {
    return sendJson(res, 200, getKitManifest(), {}, isHead);
  }

  if (pathname === "/api/sample" && method === "GET") {
    const preset = query.preset || "saas-launch-chaos";
    try {
      return sendJson(res, 200, triageFeedbackPayload({ preset }), {}, isHead);
    } catch (err) {
      return sendJson(res, 400, { error: err.message }, {}, isHead);
    }
  }

  if (pathname === "/api/sample-kit" && method === "GET") {
    const zip = buildSampleZipBuffer();
    return send(
      res,
      200,
      "application/zip",
      zip,
      {
        "Content-Disposition": 'attachment; filename="triagepulse-sample-kit.zip"',
        "Content-Length": String(zip.length),
      },
      isHead
    );
  }

  if (pathname === "/api/github-issues" && method === "GET") {
    const repo = query.repo || query.githubRepo || "";
    if (!repo) {
      return sendJson(res, 400, { error: 'Query param "repo" (owner/repo) is required.' }, {}, isHead);
    }
    try {
      const out = await fetchGitHubRepoFeedback(repo, { limit: Number(query.limit) || 15 });
      return sendJson(res, 200, out, {}, isHead);
    } catch (err) {
      return sendJson(res, 400, { error: err.message }, {}, isHead);
    }
  }

  if (pathname === "/api/triage") {
    if (method === "GET") {
      try {
        const result = triageFeedbackPayload({
          preset: query.preset || (!query.rawText ? "saas-launch-chaos" : ""),
          rawText: query.rawText || "",
          productName: query.productName || "",
        });
        return sendJson(res, 200, result, {}, isHead);
      } catch (err) {
        return sendJson(res, 400, { error: err.message }, {}, isHead);
      }
    }
    if (method === "POST") {
      try {
        const body = await readJsonBody(req);
        if (body.githubRepo) {
          const out = await fetchGitHubRepoFeedback(body.githubRepo, { limit: Number(body.limit) || 15 });
          return sendJson(res, 200, out, {}, isHead);
        }
        const result = triageFeedbackPayload(body);
        return sendJson(res, 200, result, {}, isHead);
      } catch (err) {
        return sendJson(res, 400, { error: err.message }, {}, isHead);
      }
    }
  }

  if (pathname === "/api/triage-feedback" && (method === "GET" || method === "POST")) {
    const resourceUrl = `${baseUrl}/api/triage-feedback`;
    const description =
      "Deterministic user feedback & GitHub issue clustering, RICE scoring, P0-P3 issue drafts, Slack digest & SHA-256 receipt ($0.005 Base USDC)";

    let input = {};
    if (method === "POST") {
      try {
        input = await readJsonBody(req);
      } catch {
        input = {};
      }
    } else {
      input = {
        preset: query.preset || "",
        githubRepo: query.githubRepo || query.repo || "",
        rawText: query.rawText || "",
        productName: query.productName || "",
        limit: query.limit ? Number(query.limit) : undefined,
      };
    }

    if (!input.preset && !input.rawText && !input.csvText && !input.items && !input.githubRepo) {
      input.preset = "saas-launch-chaos";
    }

    let paymentPayload = null;
    try {
      paymentPayload = extractPaymentHeader(req.headers);
    } catch (err) {
      return sendJson(res, 400, { error: `Invalid payment header: ${err.message}` });
    }

    if (!paymentPayload) {
      const body402 = buildPaymentRequiredBody({
        amountAtomic: PRICING.triageFeedbackAtomic,
        resourceUrl,
        description,
      });
      return sendJson(
        res,
        402,
        body402,
        { "PAYMENT-REQUIRED": encodeBase64Json(body402) },
        isHead
      );
    }

    const settled = await verifyAndSettleX402({
      paymentPayload,
      amountAtomic: PRICING.triageFeedbackAtomic,
      resourceUrl,
      description,
      preVerifyFn: () =>
        input.githubRepo
          ? fetchGitHubRepoFeedback(input.githubRepo, { limit: input.limit || 15 })
          : triageFeedbackPayload(input),
    });

    if (!settled.ok) {
      const headers = {};
      if (settled.status === 402) {
        const body402 = buildPaymentRequiredBody({
          amountAtomic: PRICING.triageFeedbackAtomic,
          resourceUrl,
          description,
        });
        headers["PAYMENT-REQUIRED"] = encodeBase64Json(body402);
      }
      return sendJson(res, settled.status, { error: settled.reason }, headers, isHead);
    }

    const responseObj = {
      ...settled.preResult,
      x402Settlement: {
        paidUsd: "0.005",
        payer: settled.payer,
        transaction: settled.settlement?.transaction || null,
      },
    };
    const encodedReceipt = encodeBase64Json(settled.settlement || {});
    return sendJson(
      res,
      200,
      responseObj,
      {
        "PAYMENT-RESPONSE": encodedReceipt,
        "X-PAYMENT-RESPONSE": encodedReceipt,
      },
      isHead
    );
  }

  if (pathname === "/api/verify-tx" && method === "POST") {
    try {
      const body = await readJsonBody(req);
      const out = await verifyOnChainStablecoinOrder({
        txHash: body.txHash,
        chain: body.chain || "auto",
      });
      return sendJson(res, out.verified ? 200 : 400, out);
    } catch (err) {
      return sendJson(res, 400, { verified: false, error: err.message });
    }
  }

  if (pathname === "/api/download-kit" && method === "GET") {
    const claims = verifyKitToken(query.token);
    if (!claims) {
      return sendJson(res, 403, { error: "Invalid or missing download token" }, {}, isHead);
    }
    const zip = buildZipBuffer();
    return send(
      res,
      200,
      "application/zip",
      zip,
      {
        "Content-Disposition": 'attachment; filename="triagepulse-kit-v1.0.zip"',
        "Content-Length": String(zip.length),
      },
      isHead
    );
  }

  if (pathname === "/mcp") {
    if (method === "GET") {
      return sendJson(res, 200, buildMcpDiscovery(baseUrl), {}, isHead);
    }
    if (method === "POST") {
      try {
        const body = await readJsonBody(req);
        const out = await handleMcpRequest({ body, headers: req.headers, baseUrl });
        return sendJson(res, out.status, out.body);
      } catch (err) {
        return sendJson(res, 400, { jsonrpc: "2.0", id: null, error: { code: -32700, message: err.message } });
      }
    }
  }

  return sendJson(res, 404, { error: "Not found", path: pathname }, {}, isHead);
}
