#!/usr/bin/env node
/**
 * Protocol smoke test for @tehygh/pipedream-n8n-mcp.
 *
 * Uses the official MCP TypeScript SDK client over:
 *   - stdio (the way Claude Desktop / Cursor / Cline launch `npx` servers)
 *   - Streamable HTTP (stateless hosted mode)
 *
 * Every check goes through a real JSON-RPC handshake:
 *   initialize → tools/list → tools/call (live upstream calls).
 *
 * Usage: npm run build && npm test
 */
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport, getDefaultEnvironment } from "@modelcontextprotocol/sdk/client/stdio.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const NODE = process.execPath;
const ENTRY = path.join(ROOT, "dist", "index.js");

const SAMPLE_WORKFLOW = {
  name: "Inbound Lead Enricher",
  triggers: [{ type: "http", props: { method: "POST", path: "inbound-lead" } }],
  steps: [
    {
      namespace: "normalize_lead",
      name: "Normalize Lead",
      lang: "nodejs20.x",
      props: {},
      uses: {
        registry: false,
        code: "export default defineComponent({ async run({ steps, $ }) { $.export('ok', true); return { ok: true }; } });",
      },
    },
  ],
  deployments: {},
};

const report = {
  server: "@tehygh/pipedream-n8n-mcp",
  started_at: new Date().toISOString(),
  node_version: process.version,
  servers: {},
  summary: { total: 0, passed: 0, failed: 0 },
};

function record(serverKey, check, ok, detail) {
  const s = report.servers[serverKey];
  s.checks.push({ check, ok: !!ok, detail });
  report.summary.total += 1;
  if (ok) report.summary.passed += 1;
  else report.summary.failed += 1;
  console.log(`${ok ? "PASS" : "FAIL"} [${serverKey}] ${check}${detail ? " — " + detail : ""}`);
}

function parseToolJson(result) {
  const text = result?.content?.find((c) => c.type === "text")?.text ?? "";
  try {
    return JSON.parse(text);
  } catch {
    return { _raw: text };
  }
}

async function withStdioClient(env, fn) {
  const transport = new StdioClientTransport({
    command: NODE,
    args: [ENTRY],
    env: { ...getDefaultEnvironment(), ...env },
    cwd: ROOT,
    stderr: "ignore",
  });
  const client = new Client({ name: "pipedream-n8n-mcp-smoke-test", version: "1.0.0" });
  await client.connect(transport); // JSON-RPC initialize handshake
  try {
    return await fn(client);
  } finally {
    await client.close().catch(() => {});
    await transport.close().catch(() => {});
  }
}

async function httpHealth(port, timeoutMs = 15000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/health`);
      if (res.ok) return await res.json();
    } catch {
      /* not up yet */
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`HTTP server on port ${port} did not become healthy`);
}

async function withHttpClient(port, env, fn) {
  const child = spawn(NODE, [ENTRY, "--http"], {
    cwd: ROOT,
    env: { ...process.env, ...env, PORT: String(port), MCP_TRANSPORT: "http" },
    stdio: "ignore",
  });
  try {
    const health = await httpHealth(port);
    const transport = new StreamableHTTPClientTransport(new URL(`http://127.0.0.1:${port}/mcp`));
    const client = new Client({ name: "pipedream-n8n-mcp-smoke-test-http", version: "1.0.0" });
    await client.connect(transport);
    try {
      return await fn(client, health);
    } finally {
      await client.close().catch(() => {});
      await transport.close().catch(() => {});
    }
  } finally {
    child.kill("SIGTERM");
    await new Promise((r) => setTimeout(r, 200));
  }
}

async function toolCall(client, name, args = {}, timeout = 150000) {
  return await client.callTool({ name, arguments: args }, undefined, { timeout });
}

async function testStdio() {
  const key = "pipedream-n8n-mcp/stdio";
  report.servers[key] = { serverInfo: null, protocolVersion: null, tools: [], checks: [] };
  await withStdioClient({}, async (client) => {
    const info = client.getServerVersion();
    report.servers[key].serverInfo = info;
    record(key, "initialize handshake", !!info?.name, `${info?.name}@${info?.version}`);

    const tools = await client.listTools();
    const toolNames = tools.tools.map((t) => t.name);
    report.servers[key].tools = toolNames;
    const expected = ["audit_pipedream_workflow", "convert_pipedream_to_n8n", "diff_pipedream_to_n8n", "check_workflow_audit_api_health", "pipedream_migration_facts"];
    record(key, "tools/list returns 5 tools", expected.every((n) => toolNames.includes(n)), toolNames.join(", "));

    // 1. health (also wakes the Render free-tier instance)
    const t0 = Date.now();
    const health = await toolCall(client, "check_workflow_audit_api_health", {}, 150000);
    const hJson = parseToolJson(health);
    record(key, "tools/call check_workflow_audit_api_health", health.isError !== true && hJson.ok === true, `ok=${hJson.ok}, latency=${Date.now() - t0}ms, service=${hJson.health?.service}`);

    // 2. audit (live API)
    const t1 = Date.now();
    const audit = await toolCall(client, "audit_pipedream_workflow", { workflow: SAMPLE_WORKFLOW });
    const aJson = parseToolJson(audit);
    const aWf = aJson.workflows?.[0] ?? {};
    record(
      key,
      "tools/call audit_pipedream_workflow (live API)",
      audit.isError !== true && aJson.endpoint === "audit" && typeof aWf.migration_risk_score === "number",
      `endpoint=${aJson.endpoint}, workflows=${aJson.workflows?.length}, risk=${aWf.migration_risk_score}, band=${aWf.risk_band}, hours=${aWf.estimated_hours?.label}, ${Date.now() - t1}ms`
    );

    // 3. convert (live API)
    const t2 = Date.now();
    const conv = await toolCall(client, "convert_pipedream_to_n8n", { workflow: SAMPLE_WORKFLOW });
    const cJson = parseToolJson(conv);
    const cWf = cJson.workflows?.[0] ?? {};
    record(
      key,
      "tools/call convert_pipedream_to_n8n (live API)",
      conv.isError !== true && cJson.endpoint === "convert" && Array.isArray(cWf.n8n_workflow?.nodes) && cWf.n8n_workflow.nodes.length > 0,
      `nodes=${cWf.n8n_workflow?.nodes?.length}, valid=${cWf.n8n_validation?.valid}, ${Date.now() - t2}ms`
    );

    // 4. diff (live API)
    const t3 = Date.now();
    const diff = await toolCall(client, "diff_pipedream_to_n8n", { workflow: SAMPLE_WORKFLOW });
    const dJson = parseToolJson(diff);
    const dWf = dJson.workflows?.[0] ?? {};
    record(
      key,
      "tools/call diff_pipedream_to_n8n (live API)",
      diff.isError !== true && dJson.endpoint === "diff" && typeof dWf.auto_coverage_percent === "number",
      `mapping_rows=${dWf.mapping?.length}, coverage=${dWf.auto_coverage_percent}%, ${Date.now() - t3}ms`
    );

    // 5. facts tool
    const facts = await toolCall(client, "pipedream_migration_facts", {});
    const fJson = parseToolJson(facts);
    record(key, "tools/call pipedream_migration_facts", facts.isError !== true && !!fJson.facts?.deadline, `deadline=${fJson.facts?.deadline?.slice(0, 60)}…`);

    // 6. negative: no input must return a friendly isError, not crash
    const bad = await toolCall(client, "audit_pipedream_workflow", {});
    const bJson = parseToolJson(bad);
    record(key, "tools/call audit with no input returns isError", bad.isError === true && /No workflow supplied/.test(bJson.message ?? ""), bJson.message?.slice(0, 60));
  });
}

async function testHttp() {
  const key = "pipedream-n8n-mcp/http";
  report.servers[key] = { serverInfo: null, tools: [], checks: [] };
  const port = 3917;
  await withHttpClient(port, {}, async (client, health) => {
    record(key, "GET /health", health?.status === "ok", JSON.stringify(health));
    const tools = await client.listTools();
    report.servers[key].tools = tools.tools.map((t) => t.name);
    report.servers[key].serverInfo = client.getServerVersion();
    record(key, "initialize + tools/list over Streamable HTTP", tools.tools.length === 5, tools.tools.map((t) => t.name).join(", "));
    const facts = await toolCall(client, "pipedream_migration_facts", {});
    const fJson = parseToolJson(facts);
    record(key, "tools/call over Streamable HTTP", facts.isError !== true && !!fJson.facts?.data_deletion, `data_deletion=${fJson.facts?.data_deletion?.slice(0, 50)}…`);
  });
}

async function main() {
  const failures = [];
  for (const [name, fn] of [
    ["stdio", testStdio],
    ["http", testHttp],
  ]) {
    try {
      await fn();
    } catch (err) {
      failures.push(`${name}: ${err?.stack ?? err}`);
      console.error(`SUITE ERROR [${name}]`, err);
    }
  }
  report.finished_at = new Date().toISOString();
  report.suite_errors = failures;
  const outDir = path.join(__dirname, "results");
  mkdirSync(outDir, { recursive: true });
  const outPath = path.join(outDir, "smoke-test-results.json");
  writeFileSync(outPath, JSON.stringify(report, null, 2));
  console.log(`\nSummary: ${report.summary.passed}/${report.summary.total} checks passed, ${failures.length} suite errors`);
  console.log(`Report: ${outPath}`);
  if (report.summary.failed > 0 || failures.length > 0) process.exit(1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
