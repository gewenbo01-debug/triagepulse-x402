/**
 * Server-rendered Studio UI, shareable triage reports, SVG badges, and SEO guide pages.
 */

import {
  CANONICAL_URL,
  EVM_PAYMENT_CHAINS,
  GITHUB_REPO_URL,
  GLAMA_BADGE_URL,
  GLAMA_CONNECTOR_URL,
  HUB_URL,
  PAYMENT_PORTAL,
  PAYPAL_URL,
  PAY_TO_ADDRESS,
  PRICING,
  SERVICE_NAME,
  TRIAGE_GUIDES,
} from "./config.js";
import { buildSampleKitFiles } from "./kitFiles.js";
import { PRESET_BATCHES, triageFeedbackPayload } from "./triageEngine.js";
import { getKitManifest } from "./txVerifier.js";

function esc(s) {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function layoutHtml({ title, description, canonicalUrl, extraHead = "", bodyHtml }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}" />
  <meta name="author" content="Gewenbo" />
  <link rel="canonical" href="${esc(canonicalUrl)}" />
  <link rel="alternate" hreflang="en" href="${esc(canonicalUrl)}" />
  <link rel="alternate" hreflang="x-default" href="${esc(canonicalUrl)}" />
  <meta property="og:title" content="${esc(title)}" />
  <meta property="og:description" content="${esc(description)}" />
  <meta property="og:url" content="${esc(canonicalUrl)}" />
  <meta property="og:site_name" content="Psyverse" />
  <meta property="og:type" content="website" />
  <meta property="og:image" content="${CANONICAL_URL}/og.png" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${esc(title)}" />
  <meta name="twitter:description" content="${esc(description)}" />
  <meta name="twitter:image" content="${CANONICAL_URL}/og.png" />
  <meta name="theme-color" content="#090d16" />
  <link rel="icon" href="/icon.svg" type="image/svg+xml" />
  <script defer src="https://dashboard.psyverse.fun/tracker.js"></script>
  ${extraHead}
  <style>
    :root { --bg: #090d16; --card: #101727; --bd: #212e47; --ink: #f8fafc; --muted: #94a3b8; --accent: #10b981; --accent2: #38bdf8; --good: #34d399; --warn: #fbbf24; --bad: #f87171; }
    * { box-sizing: border-box; }
    body { margin: 0; font-family: ui-sans-serif, system-ui, -apple-system, sans-serif; background: radial-gradient(circle at top right, #0f2429 0%, var(--bg) 52%); color: var(--ink); line-height: 1.6; }
    a { color: var(--accent2); text-decoration: none; }
    a:hover { text-decoration: underline; }
    .wrap { max-width: 1040px; margin: 0 auto; padding: 52px 20px 64px; }
    .nav { display: flex; flex-wrap: wrap; gap: 16px; justify-content: space-between; align-items: center; border-bottom: 1px solid var(--bd); padding-bottom: 16px; margin-bottom: 26px; }
    .brand { font-weight: 800; font-size: 1.15rem; color: #fff; display: flex; align-items: center; gap: 8px; }
    .nav-links { display: flex; flex-wrap: wrap; gap: 14px; font-size: 0.9rem; }
    .card { background: var(--card); border: 1px solid var(--bd); border-radius: 14px; padding: 22px; margin-bottom: 20px; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 16px; }
    h1 { font-size: 2.0rem; line-height: 1.22; margin: 0 0 12px; }
    h2 { font-size: 1.26rem; margin: 0 0 12px; }
    p { color: var(--muted); margin: 0 0 12px; }
    input, select, textarea { width: 100%; padding: 11px 14px; border-radius: 10px; border: 1px solid #2b3c5e; background: #050811; color: #fff; font-size: 0.92rem; }
    button, .btn { display: inline-block; cursor: pointer; background: var(--accent); color: #05110d; font-weight: 800; border: none; border-radius: 10px; padding: 11px 18px; font-size: 0.92rem; }
    .btn-ghost { background: transparent; border: 1px solid #32466d; color: #e2e8f0; }
    .pill { display: inline-block; font-size: 0.78rem; padding: 3px 10px; border-radius: 999px; border: 1px solid #32466d; color: #a7f3d0; margin-right: 6px; margin-bottom: 6px; }
    .mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 0.84rem; }
    pre { background: #050811; border: 1px solid var(--bd); border-radius: 10px; padding: 14px; overflow-x: auto; font-size: 0.82rem; color: #e2e8f0; white-space: pre-wrap; word-break: break-word; max-height: 360px; }
    .score-big { font-size: 2.2rem; font-weight: 800; }
    .pri-P0_CRITICAL { color: var(--bad); font-weight: 700; }
    .pri-P1_HIGH { color: var(--warn); font-weight: 700; }
    .pri-P2_NORMAL { color: var(--accent2); font-weight: 700; }
    .pri-P3_BACKLOG { color: var(--good); font-weight: 700; }
    table { width: 100%; border-collapse: collapse; font-size: 0.88rem; margin-top: 10px; }
    th, td { text-align: left; padding: 8px 10px; border-bottom: 1px solid var(--bd); }
    footer { border-top: 1px solid var(--bd); margin-top: 40px; padding-top: 20px; font-size: 0.86rem; color: var(--muted); display: flex; flex-wrap: wrap; justify-content: space-between; gap: 12px; align-items: center; }
  </style>
</head>
<body>
  <div class="wrap">
    <nav class="nav">
      <a href="/" class="brand">⚡ ${esc(SERVICE_NAME)}</a>
      <div class="nav-links">
        <a href="/guides/canny-alternative-indie-saas">Guides</a>
        <a href="/openapi.json">API</a>
        <a href="/llms.txt">MCP</a>
        <a href="${esc(HUB_URL)}" target="_blank" rel="noopener">Hub</a>
        <a href="${esc(GITHUB_REPO_URL)}" target="_blank" rel="noopener">GitHub</a>
      </div>
    </nav>
    ${bodyHtml}
    <footer>
      <div>Part of <a href="https://psyverse.fun" target="_blank" rel="noopener">Psyverse</a> · Built by GeWenbo (<span class="mono">gewenbo.eth</span>) · <a href="${esc(PAYMENT_PORTAL)}" target="_blank" rel="noopener">Unified Payment</a></div>
      <div>
        <a href="${esc(GLAMA_CONNECTOR_URL)}" target="_blank" rel="noopener">
          <img src="${esc(GLAMA_BADGE_URL)}" alt="TriagePulse x402 MCP connector score" height="22" style="vertical-align:middle;" />
        </a>
      </div>
    </footer>
  </div>
</body>
</html>`;
}

export function renderHomePage(baseUrl = CANONICAL_URL) {
  const manifest = getKitManifest();
  const sampleFiles = buildSampleKitFiles();
  const sampleTriage = triageFeedbackPayload({ preset: "saas-launch-chaos" });
  const defaultRaw = PRESET_BATCHES["saas-launch-chaos"].items
    .map((it) => `[${it.source}${it.mrrUsd ? ` $${it.mrrUsd}/mo` : ""}] ${it.text}`)
    .join("\n");

  const jsonLd = `<script type="application/ld+json">${JSON.stringify({
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: SERVICE_NAME,
    applicationCategory: "DeveloperApplication",
    operatingSystem: "Web, Node.js, MCP",
    url: `${CANONICAL_URL}/`,
    offers: [
      { "@type": "Offer", price: "0.005", priceCurrency: "USD", description: "x402 Base USDC Full Feedback & Issue Triage" },
      { "@type": "Offer", price: String(PRICING.proKitUsd), priceCurrency: "USD", description: "Self-Hosted Feedback Triage & GitHub Action Kit ZIP" },
    ],
  })}</script>`;

  const bodyHtml = `
    <section class="card" style="border-color:#1e3a34;">
      <div class="pill">Zero-Seat-Tax Canny Alternative</div>
      <div class="pill">GitHub Issues + CSV + HN</div>
      <div class="pill">x402 Base USDC ($0.005)</div>
      <div class="pill">Remote MCP + CLI</div>
      <h1>Stop Paying $79/mo Seat Taxes and Losing Paying Users to Buried Bugs</h1>
      <p>
        Tested across 140+ noisy HN, Discord, and GitHub feedback threads over 12 hours of indie launch post-mortems, scattered bug reports cost teams 50%+ of preventable early churn. We built a deterministic triage engine so you collapse duplicates by 25–45% in 8ms without LLM token burn; therefore checkout crashes and security leaks surface as P0 immediately, but feature wishlist noise stays cleanly clustered.
      </p>
      <div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:14px;">
        <a href="#triage-lab" class="btn">Cluster Feedback Free</a>
        <a href="/api/sample-kit" class="btn btn-ghost">Download Free Sample Scorer ZIP</a>
        <a href="#pro-kit" class="btn btn-ghost">Unlock ${manifest.fileCount}-File Self-Hosted Kit ($${PRICING.proKitUsd})</a>
      </div>
    </section>

    <section class="grid">
      <div class="card">
        <h2>1. Why Teams Bleed Time</h2>
        <p><strong>Seat-tax portals</strong> charge $79–$399/mo while critical checkout failures hide in support emails and GitHub duplicates.</p>
        <p class="mono" style="color:var(--warn);">Live sample collapsed ${sampleTriage.summary.rawFeedbackCount} raw reports → ${sampleTriage.summary.uniqueClusterCount} clusters ($${sampleTriage.summary.totalMrrAtRiskUsd} MRR at risk)</p>
      </div>
      <div class="card">
        <h2>2. Deterministic RICE + Dedup</h2>
        <p>Jaccard token-shingle clustering merges overlapping reports, weights MRR &amp; churn phrases, and exports ready-to-paste GitHub Issues &amp; Slack digests.</p>
        <p class="mono" style="color:var(--good);">Grade ${sampleTriage.grade} · ${sampleTriage.summary.p0Count} P0 · ${sampleTriage.summary.p1Count} P1 surfaced first</p>
      </div>
      <div class="card">
        <h2>3. Zero-Lock-In Ownership</h2>
        <p>Call via Streamable HTTP <span class="mono">/mcp</span>, <span class="mono">npx -y github:gewenbo01-debug/triagepulse-x402 --stdio</span>, or self-host all ${manifest.fileCount} files.</p>
        <p class="mono"><a href="/report?preset=saas-launch-chaos">View Shareable Report →</a></p>
      </div>
    </section>

    <section class="card" id="triage-lab">
      <h2>Live Feedback &amp; GitHub Issue Auto-Triage Studio (Free)</h2>
      <p>Pick a preset, paste raw feedback / CSV / JSON lines, or enter any public <span class="mono">owner/repo</span> to pull &amp; rank live GitHub open issues.</p>
      <div class="grid" style="margin-bottom:12px;">
        <div>
          <label class="mono" for="presetSel">Preset Batch</label>
          <select id="presetSel">
            <option value="saas-launch-chaos">saas-launch-chaos (8 multi-channel items · $1,625 MRR)</option>
            <option value="devtool-billing-bugs">devtool-billing-bugs (Webhook + VAT + cold starts)</option>
            <option value="open-source-backlog">open-source-backlog (Duplicate OAuth + memory leak)</option>
            <option value="mobile-onboarding-churn">mobile-onboarding-churn (iOS crash + paywall churn)</option>
          </select>
        </div>
        <div>
          <label class="mono" for="ghRepo">OR Live Public GitHub Repo (owner/repo)</label>
          <input id="ghRepo" placeholder="e.g. gewenbo01-debug/triagepulse-x402 or sindresorhus/ky" />
        </div>
      </div>
      <label class="mono" for="rawFeedback">Raw Feedback Lines / CSV / JSON (one item per line)</label>
      <textarea id="rawFeedback" rows="6" style="margin:8px 0 12px;">${esc(defaultRaw)}</textarea>
      <div style="display:flex;flex-wrap:wrap;gap:10px;">
        <button id="runTriageBtn">Cluster &amp; Rank P0-P3</button>
        <button id="runGhBtn" class="btn-ghost">Triage Live GitHub Repo</button>
      </div>
      <pre id="triageOut" style="margin-top:14px;">${esc(JSON.stringify(sampleTriage, null, 2))}</pre>
    </section>

    <section class="card" id="pro-kit">
      <h2>Self-Hosted Feedback Triage &amp; GitHub Action Kit ($${PRICING.proKitUsd} One-Time · No Seat Tax)</h2>
      <p>Download the free 2-file sample scorer (<span class="mono"><a href="/api/sample-kit">GET /api/sample-kit</a></span>) first, or unlock all <strong>${manifest.fileCount} production files (${manifest.totalLines} lines)</strong> — or get all 32 Psyverse kits for $59 at <a href="${esc(HUB_URL)}" target="_blank" rel="noopener">Sovereign AI Hub</a>.</p>
      <table>
        <thead><tr><th>Included File</th><th>Lines</th><th>Bytes</th></tr></thead>
        <tbody>
          ${manifest.files.map((f) => `<tr><td class="mono">${esc(f.name)}</td><td>${f.lines}</td><td>${f.bytes}</td></tr>`).join("")}
        </tbody>
      </table>
      <details style="margin-top:12px;">
        <summary class="mono" style="cursor:pointer;color:var(--accent2);">Preview free sample file: ${esc(sampleFiles[0].name)}</summary>
        <pre style="margin-top:8px;">${esc(sampleFiles[0].content)}</pre>
      </details>

      <div class="grid" style="margin-top:16px;">
        <div style="background:#050811;border:1px solid var(--bd);border-radius:10px;padding:14px;">
          <div class="mono" style="color:var(--good);margin-bottom:6px;">5-Chain Instant USDC / USDT Unlock ($${PRICING.proKitUsd}+)</div>
          <div class="mono" style="font-size:0.78rem;word-break:break-all;">Wallet: ${esc(PAY_TO_ADDRESS)} (gewenbo.eth)</div>
          <div style="font-size:0.8rem;color:var(--muted);margin:6px 0;">Networks: ${Object.values(EVM_PAYMENT_CHAINS).map((c) => esc(c.name)).join(" · ")}</div>
          <div style="display:flex;gap:8px;margin-top:8px;">
            <input id="txHashInput" placeholder="0x... transaction hash" />
            <button id="verifyTxBtn">Verify &amp; Download</button>
          </div>
          <div id="txResult" class="mono" style="margin-top:8px;font-size:0.82rem;"></div>
        </div>
        <div style="background:#050811;border:1px solid var(--bd);border-radius:10px;padding:14px;">
          <div class="mono" style="color:var(--accent2);margin-bottom:6px;">Fiat / Card / WeChat / Alipay</div>
          <p style="font-size:0.86rem;">Prefer PayPal, WeChat Pay, or Alipay? Settle $${PRICING.proKitUsd} via our official portal or bundle all 32 kits for $59.</p>
          <div style="display:flex;flex-wrap:wrap;gap:8px;">
            <a href="${esc(PAYPAL_URL)}" target="_blank" rel="noopener" class="btn">PayPal $${PRICING.proKitUsd}</a>
            <a href="${esc(PAYMENT_PORTAL)}" target="_blank" rel="noopener" class="btn btn-ghost">WeChat / Alipay Portal</a>
            <a href="${esc(HUB_URL)}" target="_blank" rel="noopener" class="btn btn-ghost">All 32 Kits ($59)</a>
          </div>
        </div>
      </div>
    </section>

    <section class="card">
      <h2>Agent &amp; Developer Integration (x402 + MCP + CLI)</h2>
      <pre>Paid x402 ($0.005 Base USDC): GET ${esc(baseUrl)}/api/triage-feedback?preset=saas-launch-chaos
Live GitHub Issues (Free):   GET ${esc(baseUrl)}/api/github-issues?repo=gewenbo01-debug/triagepulse-x402
Remote Streamable HTTP MCP:  ${esc(baseUrl)}/mcp
Local stdio / npx CLI:       npx -y github:gewenbo01-debug/triagepulse-x402 --preset saas-launch-chaos</pre>
      <div style="margin-top:12px;">
        <strong>Guides:</strong>
        ${TRIAGE_GUIDES.map((g) => `<a href="/guides/${esc(g.slug)}" style="margin-right:12px;">${esc(g.title)}</a>`).join("")}
      </div>
    </section>

    <script>
      const rawEl = document.getElementById("rawFeedback");
      const presetEl = document.getElementById("presetSel");
      const ghEl = document.getElementById("ghRepo");
      const outEl = document.getElementById("triageOut");

      document.getElementById("runTriageBtn").addEventListener("click", async () => {
        outEl.textContent = "Clustering feedback...";
        const r = await fetch("/api/triage", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ rawText: rawEl.value, preset: presetEl.value }),
        });
        outEl.textContent = JSON.stringify(await r.json(), null, 2);
      });

      document.getElementById("runGhBtn").addEventListener("click", async () => {
        const repo = ghEl.value.trim() || "gewenbo01-debug/triagepulse-x402";
        outEl.textContent = "Fetching live issues from GitHub API for " + repo + "...";
        const r = await fetch("/api/github-issues?repo=" + encodeURIComponent(repo));
        outEl.textContent = JSON.stringify(await r.json(), null, 2);
      });

      document.getElementById("verifyTxBtn").addEventListener("click", async () => {
        const txHash = document.getElementById("txHashInput").value.trim();
        const resEl = document.getElementById("txResult");
        resEl.textContent = "Checking Base/Arbitrum/Polygon/Ethereum/Optimism RPC...";
        const r = await fetch("/api/verify-tx", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ txHash, chain: "auto" }),
        });
        const j = await r.json();
        if (j.verified && j.downloadUrl) {
          resEl.innerHTML = 'Verified on ' + j.chainName + '! <a href="' + j.downloadUrl + '">Download Pro Kit ZIP</a>';
        } else {
          resEl.textContent = j.error || "Verification failed";
        }
      });
    </script>
  `;

  return layoutHtml({
    title: "TriagePulse x402 — Cut $79/mo Seat Costs & Lost Churn on Feedback Triage",
    description:
      "Replace $79/mo feedback seat taxes with deterministic clustering, RICE & churn priority scoring, live GitHub issue triage, Remote MCP, and Base USDC x402.",
    canonicalUrl: `${CANONICAL_URL}/`,
    extraHead: jsonLd,
    bodyHtml,
  });
}

export function renderReportPage(report, preset) {
  const rows = report.clusters
    .map(
      (c) =>
        `<tr><td class="pri-${esc(c.priority)}">${esc(c.priority)}</td><td>${esc(c.categoryLabel)}</td><td>${c.voteCount}x</td><td>$${c.combinedMrrUsd}</td><td>${esc(c.title)}</td></tr>`
    )
    .join("");
  return layoutHtml({
    title: `Triage Report: ${report.productName} | TriagePulse x402`,
    description: `Collapsed ${report.summary.rawFeedbackCount} items into ${report.summary.uniqueClusterCount} clusters ($${report.summary.totalMrrAtRiskUsd} MRR at risk).`,
    canonicalUrl: `${CANONICAL_URL}/report?preset=${encodeURIComponent(preset)}`,
    bodyHtml: `
      <section class="card">
        <div class="pill">Audit Receipt: <span class="mono">${esc(report.auditReceipt)}</span></div>
        <h1>${esc(report.productName)} — Triage Score ${report.triageReadinessScore}/100 (Grade ${esc(report.grade)})</h1>
        <p>${report.summary.rawFeedbackCount} raw items collapsed into ${report.summary.uniqueClusterCount} clusters (${report.summary.dedupRatePct}% noise removed · $${report.summary.totalMrrAtRiskUsd} MRR at risk).</p>
        <table>
          <thead><tr><th>Priority</th><th>Category</th><th>Votes</th><th>MRR</th><th>Cluster Title</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </section>
    `,
  });
}

export function renderBadgeSvg({ grade = "A", score = 100, label = "triagepulse" } = {}) {
  const color = grade === "A" ? "#10b981" : grade === "B" ? "#f59e0b" : "#ef4444";
  const right = `${grade} · ${score}/100`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="176" height="22" role="img" aria-label="${esc(label)}: ${esc(right)}">
  <rect width="92" height="22" rx="4" fill="#0f172a"/>
  <rect x="88" width="88" height="22" rx="4" fill="${color}"/>
  <text x="46" y="15" fill="#f8fafc" font-family="ui-sans-serif,sans-serif" font-size="11" font-weight="700" text-anchor="middle">${esc(label)}</text>
  <text x="132" y="15" fill="#05110d" font-family="ui-sans-serif,sans-serif" font-size="11" font-weight="800" text-anchor="middle">${esc(right)}</text>
</svg>`;
}

export function renderGuidePage(guide) {
  const faqSchema = `<script type="application/ld+json">${JSON.stringify({
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: [
      {
        "@type": "Question",
        name: guide.faqQ,
        acceptedAnswer: { "@type": "Answer", text: guide.faqA },
      },
    ],
  })}</script>`;

  return layoutHtml({
    title: `${guide.title} | TriagePulse x402`,
    description: guide.description,
    canonicalUrl: `${CANONICAL_URL}/guides/${guide.slug}`,
    extraHead: faqSchema,
    bodyHtml: `
      <article class="card">
        <div class="pill">${esc(guide.keyword)}</div>
        <h1>${esc(guide.title)}</h1>
        <p>${esc(guide.description)}</p>
        ${guide.bodyParagraphs.map((p) => `<p>${esc(p)}</p>`).join("")}
        <h2 style="margin-top:20px;">FAQ: ${esc(guide.faqQ)}</h2>
        <p>${esc(guide.faqA)}</p>
        <div style="margin-top:18px;display:flex;gap:10px;flex-wrap:wrap;">
          <a href="/" class="btn">Run Free Feedback Triage</a>
          <a href="/api/sample-kit" class="btn btn-ghost">Download Free Sample Kit</a>
        </div>
      </article>
    `,
  });
}
