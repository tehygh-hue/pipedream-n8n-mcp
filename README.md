# @tehygh/pipedream-n8n-mcp

[![Glama · one-click hosted](https://img.shields.io/badge/Glama-Deploy%20Server%20%C2%B7%20hosted-3ddc97?style=for-the-badge)](https://glama.ai/mcp/servers/tehygh-hue/pipedream-n8n-mcp) [![MCP · 5 tools](https://img.shields.io/badge/MCP-5%20tools-5b9dff?style=for-the-badge)](https://glama.ai/mcp/servers/tehygh-hue/pipedream-n8n-mcp)

**▶ Hosted, one click — no install:** open **[Glama → pipedream-n8n-mcp → Deploy Server](https://glama.ai/mcp/servers/tehygh-hue/pipedream-n8n-mcp)** and type `@pipedream-n8n-mcp …` in the chat.
**💻 Local, one line:** `npx -y github:tehygh-hue/pipedream-n8n-mcp`  ·  **🟢 Live paid API (same family):** [OFAC Sanctions Screening API on API.market](https://api.market/store/workflowrefugee/ofac-sanctions-screening)  ·  **Catalog:** [B2B API & MCP Hub](https://tehygh-hue.github.io/b2b-api-mcp-hub/)

## 1 · Copy-paste setup — Claude Desktop / Cursor / VS Code

**Claude Desktop** (`claude_desktop_config.json`) and **Cursor** (`~/.cursor/mcp.json`) — same block:

```json
{
  "mcpServers": {
    "pipedream-n8n": {
      "command": "npx",
      "args": ["-y", "github:tehygh-hue/pipedream-n8n-mcp"],
      "env": {
        "WORKFLOW_AUDIT_API_URL": "https://workflow-refugee-audit-api.onrender.com"
      }
    }
  }
}
```

**VS Code** (`.vscode/mcp.json`):

```json
{
  "servers": {
    "pipedream-n8n": {
      "type": "stdio",
      "command": "npx",
      "args": ["-y", "github:tehygh-hue/pipedream-n8n-mcp"]
    }
  }
}
```

Cline (`cline_mcp_settings.json`) and Windsurf (`mcp_config.json`) use the same `mcpServers` block. Needs Node.js ≥ 18 — no API key required.

## 2 · See it work — a real tool call (live, 2026-12-26 KST)

Prompt: *"Audit this Pipedream workflow for migration to n8n — risk score, effort estimate and step mapping."* → the model calls `audit_pipedream_workflow` with `{ "workflow": { "name": "Inbound Lead Enricher", "triggers": [{ "type": "http", ... }], "steps": [{ "namespace": "normalize_lead", ... }] } }`:

```json
{
  "service": "workflow-refugee-converter-audit",
  "endpoint": "audit",
  "summary": {
    "workflow_count": 1,
    "overall_signal": "green",
    "overall_risk_score": 5,
    "total_estimated_hours": { "low_hours": 0.17, "high_hours": 0.25, "label": "~10–15 min" },
    "deletion_deadline": "2027-04-30"
  },
  "workflows": [
    {
      "name": "Inbound Lead Enricher",
      "migration_risk_score": 5,
      "risk_band": "low",
      "estimate_label": "~10–15 min",
      "checklist": ["Update callers to the new n8n webhook URL for trigger path `inbound-lead` (the old *.m.pipedream.net URL stops working when Pipedream shuts down)."],
      "step_mapping": [
        { "step": "trigger", "source": "HTTP trigger (POST /inbound-lead)", "target": "Webhook", "status": "auto" },
        { "step": "normalize_lead", "source": "Node.js code", "target": "Code (Pipedream shim)", "status": "auto" }
      ]
    }
  ]
}
```

The same call can also return `convert_pipedream_to_n8n` (importable n8n workflow JSON) and `diff_pipedream_to_n8n` (step-by-step mapping + coverage %).

## 3 · Go further — LIVE paid API, monitors and hosted REST

- **🟢 LIVE NOW on API.market — [US Sanctions & OFAC SDN Screening API](https://api.market/store/workflowrefugee/ofac-sanctions-screening)**: fuzzy-screen people, companies, vessels, aircraft and crypto wallets against the U.S. Treasury OFAC SDN list — 0–100 match score, instant `BLOCK_AND_ESCALATE` / `MANUAL_REVIEW` / `CLEAR` decision, MCP endpoint included. **Free $0 (50 calls HARD) · Pro $19/mo · Ultra $49/mo · PAYG $0.0228/call.** First approved listing from the same 12-API family (approved 2026-12-25).
- **This server's own REST API — [Workflow Refugee Converter & Audit API](https://workflow-refugee-audit-api.onrender.com/docs)** (live on Render, keyless; the MCP server wraps it): batch audit/convert/diff for many workflows — [API.market listing](https://api.market/store/workflowrefugee/workflow-refugee-audit) still In Review (Free trial → Pro $19/mo → Ultra $49/mo when approved).
- **Live monitors (Apify Store):** [ecru_jaguar Actors](https://apify.com/ecru_jaguar) — pay-per-event, $0.80–$1.80 / 1,000 results.
- **More:** [B2B API & MCP Hub](https://tehygh-hue.github.io/b2b-api-mcp-hub/) · [free Pipedream→n8n browser tool](https://tehygh-hue.github.io/pipedream-to-n8n/) · [free Anti-Slop Agent Skills on Agensi](https://www.agensi.io/skills/anti-slop-agent-skills-free-pack-2-skills) · [free releases novel20-v1.0.0](https://github.com/tehygh-hue/b2b-api-mcp-hub/releases/tag/novel20-v1.0.0) · [paid pack waitlist](https://github.com/tehygh-hue/b2b-api-mcp-hub/issues/1)

---

**MCP server for Pipedream → n8n migration.** AI agents (Claude Desktop, Cursor, Cline, Windsurf, VS Code, Smithery, Glama) can audit a Pipedream workflow, convert it to n8n workflow JSON and diff the step mapping with one tool call.

It wraps the live **Workflow Refugee Converter & Audit API** (`https://workflow-refugee-audit-api.onrender.com` → `POST /v1/audit`, `POST /v1/convert`, `POST /v1/diff`). No API key is required to start (the hosted API is open; you may point it at your own RapidAPI gateway with `RAPIDAPI_KEY`).

> Independent tool. Not affiliated with Pipedream, Workday or n8n.

- Package: `@tehygh/pipedream-n8n-mcp` — npm publish pending; install from GitHub for now (`npx -y github:tehygh-hue/pipedream-n8n-mcp`)
- Transport: stdio (default) + Streamable HTTP (`--http` / `MCP_TRANSPORT=http`)
- Runtime: Node.js ≥ 18
- License: MIT

[![pipedream-n8n-mcp MCP server](https://glama.ai/mcp/servers/tehygh-hue/pipedream-n8n-mcp/badges/score.svg)](https://glama.ai/mcp/servers/tehygh-hue/pipedream-n8n-mcp)

---

## Tools

| Tool | What it does | Upstream call |
| --- | --- | --- |
| `audit_pipedream_workflow` | Migration risk score (0–100), risk band, effort estimate (hours), per-step mapping, Data Store / File Store data-loss risks, manual-review nodes, suggested n8n Data Table schemas | `POST /v1/audit` |
| `convert_pipedream_to_n8n` | Importable n8n workflow JSON (nodes + connections, Pipedream shim in Code nodes), `n8n_validation`, review notes | `POST /v1/convert` |
| `diff_pipedream_to_n8n` | Step-by-step source → n8n mapping (`auto` / `mapped` / `review` / `placeholder` / `skipped`), helper nodes, auto-coverage % | `POST /v1/diff` |
| `check_workflow_audit_api_health` | `GET /health` — also wakes the free-tier Render instance (30–60 s cold start) | `GET /health` |
| `pipedream_migration_facts` | Verified 2026 deprecation facts: 2026-12-17 deprecation, export tool, 2027-03-31 / 2027-04-30 deadlines, what the export ZIP does **not** contain, free guide links | local (no network) |

### Input (for the three API tools)

Pass **one** of:

```jsonc
// 1) a single Pipedream workflow object
{ "workflow": { "name": "Inbound Lead Enricher", "triggers": [...], "steps": [...] } }

// 2) files from an unzipped Pipedream project export
{ "files": [{ "path": "manifest.json", "text": "{...}" }, { "path": "workflow.json", "text": "{...}" }] }

// 3) base64 of the project_export-*.zip (max 10 MB zipped / 32 MB unzipped)
{ "zip_base64": "UEsDBBQ..." }
```

Optional `detail: "compact" | "full"` — `compact` (default) trims verbose fields for LLM context; `full` returns the raw API response.

Limits enforced by the API: 400 files · 2 MB per file · 8 MB total · ZIP 10 MB (32 MB unzipped).

### Example prompt

> "Audit this Pipedream export ZIP and tell me which steps won't survive the move to n8n, how long it will take, and what data is missing from the export. Then convert it to n8n JSON."

---

## Environment variables

| Variable | Default | Purpose |
| --- | --- | --- |
| `WORKFLOW_AUDIT_API_URL` | `https://workflow-refugee-audit-api.onrender.com` | API base URL (point to your own deployment or RapidAPI gateway) |
| `WORKFLOW_AUDIT_TIMEOUT_MS` | `90000` | Per-request timeout (Render free tier sleeps after 15 min idle; first request can take 30–60 s) |
| `RAPIDAPI_PROXY_SECRET` | — | Sent as `X-RapidAPI-Proxy-Secret` if your deployment sets one |
| `RAPIDAPI_KEY` | — | Sent as `X-RapidAPI-Key` (RapidAPI gateway usage) |
| `RAPIDAPI_HOST` | host of API URL | Sent as `X-RapidAPI-Host` |
| `MCP_TRANSPORT` | `stdio` | `http` enables the stateless Streamable HTTP server on `/mcp` |
| `PORT` | `3000` | HTTP port |

---

## Response notes

- The API is **stateless** — nothing you send is stored between calls (the response carries `request_id` and `generated_at`).
- Cold start: the free Render instance sleeps after 15 minutes idle. The server retries 429/502/503/504 up to 3 times; call `check_workflow_audit_api_health` first if you want to wake it before a large batch.
- Errors are returned as MCP tool results with `isError: true` and a JSON body (`{ error, tool, message, api_base_url, next }`) — the server never crashes on a bad input.

## Free migration resources (disclosure: made by the same author)

- Free in-browser analyzer/converter (no upload; 1 workflow free; batch runs via the REST API or the [paid pack waitlist](https://github.com/tehygh-hue/b2b-api-mcp-hub/issues/1)): https://tehygh-hue.github.io/pipedream-to-n8n/
- Guides:
  - Step mapping: https://tehygh-hue.github.io/pipedream-to-n8n/guides/pipedream-to-n8n-step-mapping.html
  - Exporting on Pipedream Free/Basic: https://tehygh-hue.github.io/pipedream-to-n8n/guides/export-pipedream-free-plan.html
  - Data Store → n8n Data Table: https://tehygh-hue.github.io/pipedream-to-n8n/guides/datastore-to-n8n-data-table.html

## Development

```bash
npm install
npm run build
npm test          # JSON-RPC smoke test: initialize / tools/list / tools/call over stdio + HTTP
npm run test:unit # pure logic unit tests
```

### From GitHub (before the npm package is published)

```bash
npx -y github:tehygh-hue/pipedream-n8n-mcp
```

The `dist/` build is committed, so the GitHub install runs without a build step.

### Test results (re-verified 2026-12-26, KST · v1.0.2)

- `npm test` — **11/11** checks passed (`tests/results/smoke-test-results.json`): initialize handshake, `tools/list` (5 tools), `check_workflow_audit_api_health` (ok), `audit_pipedream_workflow` (risk 5 / low / ~10–15 min), `convert_pipedream_to_n8n` (2 nodes, valid), `diff_pipedream_to_n8n` (100% coverage), `pipedream_migration_facts`, invalid-input `isError`, and Streamable HTTP `GET /health` + initialize + tools/list + tools/call.
- `npm run test:unit` — **7/7** passed (`tests/results/unit-test-results.json`).
- The same run also covered the sibling server `@tehygh/regulatory-recall-mcp` (24/24 across both, 19/19 unit).

---

## MCP directories

- **Glama** — https://glama.ai/mcp/servers/tehygh-hue/pipedream-n8n-mcp · [score badge](https://glama.ai/mcp/servers/tehygh-hue/pipedream-n8n-mcp/badges/score.svg) — browse the tools and quality score, or test the server online with the Glama MCP Inspector.
- **Official MCP Registry** — `io.github.tehygh-hue/pipedream-n8n-mcp` (manifest: `server.json`).
- **Smithery** — stdio start command and optional config fields in `smithery.yaml`.

---

## Part of a 12-API family (same author)

This server wraps API #1 of a 12-API micro-B2B line (FastAPI + OpenAPI 3.1). The REST APIs add scored decisions, batching, and hosted endpoints; the MCP servers wrap the live API or the official keyless data directly so agents can start free.

| # | API | Live base URL | GitHub |
| --- | --- | --- | --- |
| 1 | **Workflow Refugee Converter & Audit API** — wrapped by this server | https://workflow-refugee-audit-api.onrender.com | [tehygh-hue/workflow-refugee-audit-api](https://github.com/tehygh-hue/workflow-refugee-audit-api) |
| 2 | US Compliance & Recall Risk API | https://us-compliance-recall-risk-api.onrender.com | [tehygh-hue/us-compliance-recall-risk-api](https://github.com/tehygh-hue/us-compliance-recall-risk-api) |
| 3 | Dependency Patch Priority & Exploit Risk API | https://dependency-patch-priority-api.onrender.com | [tehygh-hue/dependency-patch-priority-api](https://github.com/tehygh-hue/dependency-patch-priority-api) |
| 4 | Federal Register Change-Diff Decision API | https://federal-register-change-diff-api.onrender.com | [tehygh-hue/federal-register-change-diff-api](https://github.com/tehygh-hue/federal-register-change-diff-api) |
| 5 | USAspending Federal Contract Recompete Radar API | https://usaspending-recompete-radar-api.onrender.com | [tehygh-hue/usaspending-recompete-radar-api](https://github.com/tehygh-hue/usaspending-recompete-radar-api) |
| 6 | SEC EDGAR 8-K Material Event & Risk Signal API | https://sec-8k-signals-api.onrender.com | [tehygh-hue/sec-8k-signals-api](https://github.com/tehygh-hue/sec-8k-signals-api) |
| 7 | ClinicalTrials.gov Sponsor Compliance & Delay Radar API | https://clinical-trials-radar-api.onrender.com | [tehygh-hue/clinical-trials-radar-api](https://github.com/tehygh-hue/clinical-trials-radar-api) |
| 8 | US Sanctions & OFAC SDN Screening API | https://ofac-sanctions-screening-api.onrender.com | [tehygh-hue/ofac-sanctions-screening-api](https://github.com/tehygh-hue/ofac-sanctions-screening-api) |
| 9 | US Supply-Chain Disruption & Hazard Alert API | https://supply-chain-hazard-api.onrender.com | [tehygh-hue/supply-chain-hazard-api](https://github.com/tehygh-hue/supply-chain-hazard-api) |
| 10 | Stack EOL & Deprecation Risk Radar API | https://stack-eol-risk-radar-api.onrender.com | [tehygh-hue/stack-eol-risk-radar-api](https://github.com/tehygh-hue/stack-eol-risk-radar-api) |
| 11 | Domain & Email Trust Posture Audit API | https://domain-trust-radar-api.onrender.com | [tehygh-hue/domain-trust-radar-api](https://github.com/tehygh-hue/domain-trust-radar-api) |
| 12 | Open-Source License Compliance & Copyleft Risk Audit API | https://oss-license-compliance-api.onrender.com | [tehygh-hue/oss-license-compliance-api](https://github.com/tehygh-hue/oss-license-compliance-api) |

> Render free-tier services sleep after 15 minutes idle — the first request can take 30–60 s to wake. Sibling MCP server: [`tehygh-hue/regulatory-recall-mcp`](https://github.com/tehygh-hue/regulatory-recall-mcp).

---

## License

MIT
