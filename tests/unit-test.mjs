#!/usr/bin/env node
/**
 * Network-free unit tests for the pure logic module built by @tehygh/pipedream-n8n-mcp.
 * Usage: npm run build && npm run test:unit
 */
import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

const pd = await import(pathToFileURL(path.join(ROOT, "dist", "logic.js")).href);

const results = [];
function test(name, fn) {
  try {
    fn();
    results.push({ name, ok: true });
    console.log(`PASS ${name}`);
  } catch (err) {
    results.push({ name, ok: false, error: String(err?.message ?? err) });
    console.log(`FAIL ${name} — ${err?.message ?? err}`);
  }
}

test("pd.buildInputPayload prefers zip_base64", () => {
  const p = pd.buildInputPayload({ zip_base64: " QUJD ", workflow: { steps: [] } });
  assert.deepEqual(p, { zip_base64: "QUJD" });
});
test("pd.buildInputPayload uses files when no zip", () => {
  const files = [{ path: "manifest.json", text: "{}" }];
  assert.deepEqual(pd.buildInputPayload({ files, workflow: { steps: [] } }), { files });
});
test("pd.buildInputPayload wraps a single workflow object", () => {
  const wf = { name: "w", steps: [] };
  assert.deepEqual(pd.buildInputPayload({ workflow: wf }), { workflow: wf });
});
test("pd.buildInputPayload rejects empty input with a helpful message", () => {
  assert.throws(() => pd.buildInputPayload({}), /No workflow supplied/);
});

const auditFixture = {
  service: "workflow-refugee-converter-audit",
  endpoint: "audit",
  api_version: "1.0.0",
  generated_at: "2026-12-23T00:00:00Z",
  input_format: "single_workflow",
  project: { name: "demo", workflow_count: 1 },
  summary: { workflow_count: 1, overall_risk_score: 42 },
  workflows: [
    {
      id: "wf_1",
      name: "demo",
      file_path: "workflow.json",
      inactive: false,
      signal: "yellow",
      estimate_label: "~1–2 h",
      migration_risk_score: 42,
      risk_band: "medium",
      risk_breakdown: [{ factor: "base signal (yellow)", points: 25 }],
      estimated_hours: { low_hours: 1, high_hours: 2, label: "~1–2 h" },
      findings_by_severity: { red: 0, yellow: 1, info: 0 },
      findings: [{ severity: "yellow", title: "Data Store usage" }],
      checklist: ["dump data store"],
      step_mapping: [{ step: "s", source: "Node.js code", target: "Code", status: "auto" }],
      counts: { steps: 1 },
      data_store_risks: { detected: true, risk_level: "high" },
      file_store_risks: { detected: false, risk_level: "none" },
      manual_review_nodes: [],
      data_table_schemas: [{ table: "demo_state" }],
      manifest_warnings: [],
      n8n_workflow: { nodes: [{ name: "n" }], connections: {} },
      node_count: 1,
      review_notes: [],
      n8n_validation: { valid: true, errors: [], warnings: [] },
    },
  ],
};
test("pd.compactAudit keeps endpoint + summary and trims non-audit fields", () => {
  const out = pd.compactAudit(auditFixture);
  assert.equal(out.endpoint, "audit");
  assert.equal(out.summary.overall_risk_score, 42);
  assert.equal(out.workflows[0].migration_risk_score, 42);
  assert.equal(out.workflows[0].n8n_workflow, undefined);
  assert.ok(Array.isArray(out.workflows[0].findings));
});
test("pd.compactConvert keeps the n8n workflow and validation, drops audit detail", () => {
  const out = pd.compactConvert(auditFixture);
  assert.equal(out.endpoint, "audit");
  assert.ok(Array.isArray(out.workflows[0].n8n_workflow.nodes));
  assert.equal(out.workflows[0].n8n_validation.valid, true);
  assert.equal(out.workflows[0].step_mapping, undefined);
});
test("pd.compactDiff keeps mapping rows and coverage", () => {
  const diffFixture = {
    ...auditFixture,
    endpoint: "diff",
    workflows: [
      {
        id: "wf_1",
        name: "demo",
        source_summary: { steps: 1 },
        target_summary: { node_count: 1 },
        mapping: [{ step: "s", status: "auto" }],
        mapping_counts: { auto: 1 },
        auto_coverage_percent: 100,
        added_nodes: [],
        manual_review_nodes: [],
        n8n_validation: { valid: true },
        findings: ["should be dropped"],
      },
    ],
  };
  const out = pd.compactDiff(diffFixture);
  assert.equal(out.endpoint, "diff");
  assert.equal(out.workflows[0].auto_coverage_percent, 100);
  assert.equal(out.workflows[0].mapping.length, 1);
  assert.equal(out.workflows[0].findings, undefined);
});

const outDir = path.join(__dirname, "results");
mkdirSync(outDir, { recursive: true });
const failed = results.filter((r) => !r.ok);
const report = {
  finished_at: new Date().toISOString(),
  total: results.length,
  passed: results.length - failed.length,
  failed: failed.length,
  results,
};
const outPath = path.join(outDir, "unit-test-results.json");
writeFileSync(outPath, JSON.stringify(report, null, 2));
console.log(`\nUnit summary: ${report.passed}/${report.total} passed`);
console.log(`Report: ${outPath}`);
if (failed.length > 0) process.exit(1);
