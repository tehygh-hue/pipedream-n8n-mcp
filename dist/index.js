#!/usr/bin/env node
/**
 * @tehygh/pipedream-n8n-mcp
 *
 * MCP server for Pipedream → n8n migration work.
 * Wraps the live "Workflow Refugee Converter & Audit API"
 * (default: https://workflow-refugee-audit-api.onrender.com) so AI agents
 * (Claude Desktop, Cursor, Cline, Windsurf, …) can audit, convert and diff
 * Pipedream workflow exports with one tool call.
 *
 * Transports:
 *   - stdio (default):  npx -y @tehygh/pipedream-n8n-mcp
 *   - Streamable HTTP:  MCP_TRANSPORT=http PORT=3000 npx -y @tehygh/pipedream-n8n-mcp
 *                       (or pass --http)
 *
 * Environment:
 *   WORKFLOW_AUDIT_API_URL   API base URL (default https://workflow-refugee-audit-api.onrender.com)
 *   WORKFLOW_AUDIT_TIMEOUT_MS per-request timeout (default 90000 — Render free tier cold starts)
 *   RAPIDAPI_PROXY_SECRET    optional X-RapidAPI-Proxy-Secret header
 *   RAPIDAPI_KEY             optional X-RapidAPI-Key (if you call through the RapidAPI gateway)
 *   RAPIDAPI_HOST            optional X-RapidAPI-Host
 */
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { z } from "zod";
import http from "node:http";
import { buildInputPayload, compactAudit, compactConvert, compactDiff } from "./logic.js";
const SERVER_NAME = "pipedream-n8n-mcp";
const SERVER_TITLE = "@tehygh/pipedream-n8n-mcp";
const VERSION = "1.0.2";
const DEFAULT_BASE_URL = "https://workflow-refugee-audit-api.onrender.com";
const FREE_TOOL_URL = "https://tehygh-hue.github.io/pipedream-to-n8n/";
const GUIDE_URLS = {
    step_mapping: "https://tehygh-hue.github.io/pipedream-to-n8n/guides/pipedream-to-n8n-step-mapping.html",
    export_free_plan: "https://tehygh-hue.github.io/pipedream-to-n8n/guides/export-pipedream-free-plan.html",
    datastore_to_data_table: "https://tehygh-hue.github.io/pipedream-to-n8n/guides/datastore-to-n8n-data-table.html",
};
function log(...args) {
    // stdout is reserved for the stdio JSON-RPC stream
    console.error(`[${SERVER_NAME}]`, ...args);
}
function getBaseUrl() {
    const raw = (process.env.WORKFLOW_AUDIT_API_URL || DEFAULT_BASE_URL).trim();
    return raw.replace(/\/+$/, "");
}
function getTimeoutMs() {
    const n = Number(process.env.WORKFLOW_AUDIT_TIMEOUT_MS || 90000);
    return Number.isFinite(n) && n >= 1000 ? n : 90000;
}
class ApiError extends Error {
    status;
    body;
    constructor(message, status, body) {
        super(message);
        this.name = "ApiError";
        this.status = status;
        this.body = body;
    }
}
class InputError extends Error {
    constructor(message) {
        super(message);
        this.name = "InputError";
    }
}
function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}
async function apiRequest(path, opts = {}) {
    const base = getBaseUrl();
    const url = `${base}${path}`;
    const headers = {
        Accept: "application/json",
        "User-Agent": `${SERVER_TITLE}/${VERSION}`,
    };
    if (opts.body !== undefined)
        headers["Content-Type"] = "application/json";
    const proxySecret = (process.env.RAPIDAPI_PROXY_SECRET || "").trim();
    if (proxySecret)
        headers["X-RapidAPI-Proxy-Secret"] = proxySecret;
    const rapidKey = (process.env.RAPIDAPI_KEY || "").trim();
    if (rapidKey) {
        headers["X-RapidAPI-Key"] = rapidKey;
        const host = (process.env.RAPIDAPI_HOST || "").trim();
        if (host)
            headers["X-RapidAPI-Host"] = host;
        else {
            try {
                headers["X-RapidAPI-Host"] = new URL(base).host;
            }
            catch {
                /* ignore malformed URL — fetch will report it */
            }
        }
    }
    const timeoutMs = getTimeoutMs();
    const maxAttempts = 3;
    let lastError;
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), timeoutMs);
        try {
            const res = await fetch(url, {
                method: opts.method ?? (opts.body !== undefined ? "POST" : "GET"),
                headers,
                body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
                signal: controller.signal,
            });
            clearTimeout(timer);
            const text = await res.text();
            if (res.ok) {
                if (!text)
                    return {};
                try {
                    return JSON.parse(text);
                }
                catch {
                    throw new ApiError("The API returned a non-JSON response.", res.status, text.slice(0, 500));
                }
            }
            // Render free tier cold starts can surface as 502/503/504 — retry those briefly.
            if ([429, 502, 503, 504].includes(res.status) && attempt < maxAttempts) {
                await sleep(1500 * attempt);
                continue;
            }
            throw new ApiError(`The audit API responded with HTTP ${res.status}.`, res.status, text.slice(0, 800));
        }
        catch (err) {
            clearTimeout(timer);
            if (err instanceof ApiError)
                throw err;
            lastError = err;
            if (attempt < maxAttempts) {
                await sleep(1500 * attempt);
                continue;
            }
        }
    }
    throw lastError instanceof Error ? lastError : new Error("Unknown network error");
}
function describeError(err) {
    if (err instanceof InputError || (err instanceof Error && err.name === "InputError"))
        return err.message;
    if (err instanceof ApiError) {
        let detail = "";
        try {
            const parsed = JSON.parse(err.body);
            detail = typeof parsed.detail === "string" ? parsed.detail : JSON.stringify(parsed.detail ?? parsed.error ?? "");
        }
        catch {
            detail = err.body;
        }
        return `${err.message}${detail ? ` Detail: ${detail}` : ""}`;
    }
    if (err instanceof Error) {
        if (err.name === "AbortError" || /aborted|timeout/i.test(err.message)) {
            return `The request to ${getBaseUrl()} timed out after ${getTimeoutMs()} ms. The API may be waking from a free-tier cold start — retry in ~30 s or raise WORKFLOW_AUDIT_TIMEOUT_MS.`;
        }
        return `${err.name}: ${err.message}`;
    }
    return String(err);
}
function jsonResult(payload, isError = false) {
    const result = {
        content: [{ type: "text", text: JSON.stringify(payload, null, 2) }],
    };
    if (isError)
        result.isError = true;
    return result;
}
// ---------------------------------------------------------------------------
// input + response shaping
// ---------------------------------------------------------------------------
const commonInput = {
    workflow: z
        .record(z.any())
        .optional()
        .describe("Pipedream workflow JSON object (with steps/triggers). Use this for a single workflow. Example: {\"name\":\"Inbound Lead Enricher\",\"triggers\":[{\"type\":\"http\",\"props\":{\"method\":\"POST\",\"path\":\"inbound-lead\"}}],\"steps\":[...]}"),
    files: z
        .array(z.object({ path: z.string(), text: z.string() }))
        .optional()
        .describe("Files from an unzipped Pipedream project export: [{path: 'manifest.json', text: '...'}, ...]. Limits: 400 files, 2 MB per file, 8 MB total."),
    zip_base64: z
        .string()
        .optional()
        .describe("Base64-encoded Pipedream project_export-*.zip (max 10 MB zipped / 32 MB unzipped)."),
    detail: z
        .enum(["compact", "full"])
        .default("compact")
        .describe("'compact' (default) trims verbose fields for LLM context; 'full' returns the raw API response."),
};
const ANNOTATIONS = {
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: true,
};
function buildServer() {
    const server = new McpServer({
        name: SERVER_TITLE,
        version: VERSION,
    });
    server.registerTool("audit_pipedream_workflow", {
        title: "Audit Pipedream workflow for n8n migration",
        description: "Audit a Pipedream workflow (or a whole project export ZIP) for migration to n8n. Returns migration_risk_score (0-100), risk_band, effort estimate in hours, per-step mapping, data-loss findings (Data Store / File Store records are NOT included in Pipedream's export and are deleted 2027-04-30), manual-review nodes and suggested n8n Data Table schemas. Runs against the live Workflow Refugee API. Independent tool, not affiliated with Pipedream or n8n.",
        inputSchema: commonInput,
        annotations: ANNOTATIONS,
    }, async (args) => {
        try {
            const payload = buildInputPayload(args);
            const result = await apiRequest("/v1/audit", { method: "POST", body: payload });
            const out = args.detail === "full" ? result : compactAudit(result);
            return jsonResult(out);
        }
        catch (err) {
            return jsonResult({
                error: true,
                tool: "audit_pipedream_workflow",
                message: describeError(err),
                api_base_url: getBaseUrl(),
                next: "If the API is cold-starting, call check_workflow_audit_api_health and retry. Free written mapping guide: " + GUIDE_URLS.step_mapping,
            }, true);
        }
    });
    server.registerTool("convert_pipedream_to_n8n", {
        title: "Convert Pipedream workflow to n8n workflow JSON",
        description: "Convert a Pipedream workflow (or project export) into an importable n8n workflow JSON (nodes + connections, Code nodes use a Pipedream shim for $.export / steps). Returns the n8n_workflow, node_count, n8n_validation, review_notes for manual follow-up, and the migration risk summary. Runs against the live Workflow Refugee API. Independent tool, not affiliated with Pipedream or n8n.",
        inputSchema: commonInput,
        annotations: ANNOTATIONS,
    }, async (args) => {
        try {
            const payload = buildInputPayload(args);
            const result = await apiRequest("/v1/convert", { method: "POST", body: payload });
            const out = args.detail === "full" ? result : compactConvert(result);
            return jsonResult(out);
        }
        catch (err) {
            return jsonResult({
                error: true,
                tool: "convert_pipedream_to_n8n",
                message: describeError(err),
                api_base_url: getBaseUrl(),
                next: "Free browser-only converter (1 workflow free): " + FREE_TOOL_URL,
            }, true);
        }
    });
    server.registerTool("diff_pipedream_to_n8n", {
        title: "Diff Pipedream steps against the converted n8n nodes",
        description: "Diff a Pipedream workflow against the n8n workflow the converter produces from the same input (this converts the input; it does not compare an existing n8n file). Runs POST /v1/diff on the live Workflow Refugee API and returns, per workflow: mapping rows in step order with status auto, mapped, review, placeholder or skipped; added_nodes (trigger and helper nodes); manual_review_nodes; auto_coverage_percent; and n8n_validation. Source steps are matched to n8n nodes by exact step name or '<step> ' prefix. Input limits match convert: workflow JSON, files up to 400 (2 MB each, 8 MB total) or a ZIP up to 10 MB (32 MB unzipped); larger or unsupported steps come back as review rows rather than auto mappings. Returns compact JSON by default; detail='full' returns the raw API response.",
        inputSchema: commonInput,
        annotations: ANNOTATIONS,
    }, async (args) => {
        try {
            const payload = buildInputPayload(args);
            const result = await apiRequest("/v1/diff", { method: "POST", body: payload });
            const out = args.detail === "full" ? result : compactDiff(result);
            return jsonResult(out);
        }
        catch (err) {
            return jsonResult({
                error: true,
                tool: "diff_pipedream_to_n8n",
                message: describeError(err),
                api_base_url: getBaseUrl(),
            }, true);
        }
    });
    server.registerTool("check_workflow_audit_api_health", {
        title: "Check Workflow Refugee API health",
        description: "Call GET /health on the Workflow Refugee API. Useful to wake the free-tier Render instance (first request after idle can take 30-60 s) before running a large audit, or to verify the service is reachable.",
        inputSchema: {},
        annotations: { ...ANNOTATIONS, idempotentHint: true },
    }, async () => {
        const started = Date.now();
        try {
            const health = await apiRequest("/health", { method: "GET" });
            return jsonResult({
                ok: true,
                api_base_url: getBaseUrl(),
                latency_ms: Date.now() - started,
                health,
                endpoints: {
                    audit: "POST /v1/audit",
                    convert: "POST /v1/convert",
                    diff: "POST /v1/diff",
                    openapi: "GET /openapi.json",
                },
            });
        }
        catch (err) {
            return jsonResult({
                ok: false,
                api_base_url: getBaseUrl(),
                latency_ms: Date.now() - started,
                message: describeError(err),
            }, true);
        }
    });
    server.registerTool("pipedream_migration_facts", {
        title: "Verified Pipedream Workflows deprecation facts and free migration resources",
        description: "Returns the verified 2026 facts about the Pipedream Workflows deprecation, what the official export ZIP does not contain, and links to free migration guides + a free browser-only converter. Use this when a user asks 'what happens to my Pipedream workflows', 'what is the deadline' or 'what does the export miss'.",
        inputSchema: {},
        annotations: { ...ANNOTATIONS, idempotentHint: true },
    }, async () => jsonResult({
        as_of: "2026-12-23",
        facts: {
            status: "Pipedream Workflows and String were deprecated effective 2026-12-17 (service went offline 2026-12-04 after a security incident and will not be restored).",
            export_tool: "https://connect.pipedream.com/@/workflows-export (restored 2026-12-18).",
            deadline: "Pipedream docs say the exporter is available until 2027-04-30; the 2026-12-17 customer email says through 2027-03-31. Plan for 2027-03-31.",
            data_deletion: "All Workflows data — including connected-account OAuth tokens — is deleted 2027-04-30.",
            export_zip_contents: "manifest.json + one JSON per workflow (latest deployed version only).",
            not_in_export: [
                "Data Store records and File Store files",
                "environment variables and event history",
                "secret / unknown props (replaced by <redacted>)",
                "connected accounts (reduced to authProvisionId)",
                "private multi-file component code",
            ],
            limits: "A project over 500 workflows or 256 MB gets truncated: true (skipped_export_limit).",
            free_basic_gotcha: "On Free/Basic the official ZIP export writes to File Store (Advanced+), so the button may be missing; REST fallback is GET https://api.pipedream.com/v1/workflows/{workflow_id}?org_id={org_id} one workflow at a time (no list endpoint).",
            n8n_code_node: "n8n Cloud Code node allows only JS crypto + moment; Python library imports are not available. Self-hosted needs NODE_FUNCTION_ALLOW_EXTERNAL / NODE_FUNCTION_ALLOW_BUILTIN.",
        },
        free_resources: {
            browser_converter: FREE_TOOL_URL,
            guides: GUIDE_URLS,
            paid_batch_unlock: "Paid batch unlock $9 / $19 / $29 — checkout opening soon; join the waitlist: https://github.com/tehygh-hue/b2b-api-mcp-hub/issues/1 (optional; everything runs in the browser, no upload).",
        },
        api_tools_in_this_server: ["audit_pipedream_workflow", "convert_pipedream_to_n8n", "diff_pipedream_to_n8n", "check_workflow_audit_api_health"],
        disclosure: "Built by the maker of the Workflow Refugee API and the free pipedream-to-n8n web tool. Not affiliated with Pipedream, Workday or n8n.",
    }));
    return server;
}
// ---------------------------------------------------------------------------
// Streamable HTTP transport (stateless) for hosted / Smithery-style deploys
// ---------------------------------------------------------------------------
const MAX_BODY_BYTES = 25 * 1024 * 1024; // zip_base64 payloads can be a few MB
function readBody(req) {
    return new Promise((resolve, reject) => {
        const chunks = [];
        let size = 0;
        req.on("data", (chunk) => {
            size += chunk.length;
            if (size > MAX_BODY_BYTES) {
                reject(new InputError(`Request body exceeds ${MAX_BODY_BYTES} bytes.`));
                req.destroy();
                return;
            }
            chunks.push(chunk);
        });
        req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
        req.on("error", reject);
    });
}
function sendJson(res, status, payload) {
    const body = JSON.stringify(payload);
    res.writeHead(status, { "Content-Type": "application/json", "Content-Length": Buffer.byteLength(body) });
    res.end(body);
}
async function startHttpServer() {
    const port = Number(process.env.PORT || 3000);
    const host = process.env.HOST || "0.0.0.0";
    const httpServer = http.createServer(async (req, res) => {
        const url = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
        if (req.method === "GET" && url.pathname === "/health") {
            sendJson(res, 200, { status: "ok", server: SERVER_TITLE, version: VERSION, transport: "streamable-http" });
            return;
        }
        if (url.pathname === "/mcp") {
            if (req.method !== "POST") {
                res.setHeader("Allow", "POST");
                sendJson(res, 405, {
                    jsonrpc: "2.0",
                    error: { code: -32000, message: "Method not allowed. This stateless server only accepts POST /mcp." },
                    id: null,
                });
                return;
            }
            try {
                const raw = await readBody(req);
                const body = raw ? JSON.parse(raw) : undefined;
                const server = buildServer();
                const transport = new StreamableHTTPServerTransport({
                    sessionIdGenerator: undefined,
                    enableJsonResponse: true,
                });
                res.on("close", () => {
                    void transport.close();
                    void server.close();
                });
                await server.connect(transport);
                await transport.handleRequest(req, res, body);
            }
            catch (err) {
                if (!res.headersSent) {
                    sendJson(res, 400, {
                        jsonrpc: "2.0",
                        error: { code: -32700, message: describeError(err) },
                        id: null,
                    });
                }
            }
            return;
        }
        sendJson(res, 404, { error: "Not found. Use POST /mcp (MCP Streamable HTTP) or GET /health." });
    });
    await new Promise((resolve) => httpServer.listen(port, host, resolve));
    log(`Streamable HTTP MCP server listening on http://${host}:${port}/mcp (health: /health)`);
}
async function startStdioServer() {
    const server = buildServer();
    const transport = new StdioServerTransport();
    await server.connect(transport);
    log(`stdio MCP server started (v${VERSION}); API base: ${getBaseUrl()}`);
}
async function main() {
    const useHttp = process.argv.includes("--http") || (process.env.MCP_TRANSPORT || "").toLowerCase() === "http";
    if (useHttp)
        await startHttpServer();
    else
        await startStdioServer();
}
main().catch((err) => {
    log("fatal:", err);
    process.exit(1);
});
