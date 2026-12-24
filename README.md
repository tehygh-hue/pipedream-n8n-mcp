# @tehygh/pipedream-n8n-mcp

> **Start here — install in one line:** `npx -y github:tehygh-hue/pipedream-n8n-mcp`
>
> **Live API:** https://workflow-refugee-audit-api.onrender.com/docs · **Catalog:** https://tehygh-hue.github.io/b2b-api-mcp-hub/

| Step | Go |
| --- | --- |
| 1. Install (stdio, works now) | `npx -y github:tehygh-hue/pipedream-n8n-mcp` |
| 2. Wake / verify the live API | [health](https://workflow-refugee-audit-api.onrender.com/health) · [Swagger /docs](https://workflow-refugee-audit-api.onrender.com/docs) · [OpenAPI](https://workflow-refugee-audit-api.onrender.com/openapi.json) |
| 3. Compare all assets | [B2B API & MCP Hub](https://tehygh-hue.github.io/b2b-api-mcp-hub/) — 12 APIs, 5 Apify Actors, 2 MCP servers, 5 free releases |
| 4. Upgrade (REST API) | [Workflow Refugee API on API.market](https://api.market/store/workflowrefugee/workflow-refugee-audit) — Free trial → Pro $19/mo → Ultra $49/mo (listing In Review) |
| 5. Upgrade (monitors, live now) | [Apify Store — ecru_jaguar](https://apify.com/ecru_jaguar) — pay-per-event Actors, $0.80–$1.80 / 1,000 results |
| 6. Paid pack waitlist | [Waitlist issue #1](https://github.com/tehygh-hue/b2b-api-mcp-hub/issues/1) |
| Free extras | [Anti-Slop Agent Skills — LIVE on Agensi](https://www.agensi.io/skills/anti-slop-agent-skills-free-pack-2-skills) · [GitHub Release novel20-v1.0.0](https://github.com/tehygh-hue/b2b-api-mcp-hub/releases/tag/novel20-v1.0.0) |

**MCP server for Pipedream → n8n migration.** AI agents (Claude Desktop, Cursor, Cline, Windsurf, VS Code, Smithery, Glama) can audit a Pipedream workflow, convert it to n8n workflow JSON and diff the step mapping with one tool call.

It wraps the live **Workflow Refugee Converter & Audit API** (`https://workflow-refugee-audit-api.onrender.com` → `POST /v1/audit`, `POST /v1/convert`, `POST /v1/diff`). No API key is required to start (the hosted API is open; you may point it at your own RapidAPI gateway with `RAPIDAPI_KEY`).

> Independent tool. Not affiliated with Pipedream, Workday or n8n.

- Package: `@tehygh/pipedream-n8n-mcp` — npm publish pending; install from GitHub for now (`npx -y github:tehygh-hue/pipedream-n8n-mcp`)
- Transport: stdio (default) + Streamable HTTP (`--http` / `MCP_TRANSPORT=http`)
- Runtime: Node.js ≥ 18
- License: MIT

[![pipedream-n8n-mcp MCP server](https://glama.ai/mcp/servers/tehygh-hue/pipedream-n8n-mcp/badges/score.svg)](https://glama.ai/mcp/servers/tehygh-hue/pipedream-n8n-mcp)

---

## Quick start

### Claude Desktop (`claude_desktop_config.json`)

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

### Cursor (`~/.cursor/mcp.json`)

```json
{
  "mcpServers": {
    "pipedream-n8n": {
      "command": "npx",
      "args": ["-y", "github:tehygh-hue/pipedream-n8n-mcp"]
    }
  }
}
```

### Cline (`cline_mcp_settings.json`) / Windsurf (`mcp_config.json`)

Same `mcpServers` block as above.

### VS Code (`.vscode/mcp.json`)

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

### Streamable HTTP (hosted or local)

```bash
MCP_TRANSPORT=http PORT=3000 npx -y github:tehygh-hue/pipedream-n8n-mcp
# or: npx -y github:tehygh-hue/pipedream-n8n-mcp --http
# MCP endpoint: POST http://localhost:3000/mcp
# health:       GET  http://localhost:3000/health
```

The HTTP mode is stateless (no session IDs) so it works behind any serverless host or tunnel.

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

### Test results (re-verified 2026-12-23, KST)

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
