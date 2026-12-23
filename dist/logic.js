/**
 * Pure, network-free helpers for @tehygh/pipedream-n8n-mcp
 * (request payload building and compact response shaping).
 * Kept in a separate module so they can be unit-tested without starting the server.
 */
export class InputValidationError extends Error {
    constructor(message) {
        super(message);
        this.name = "InputError";
    }
}
export function buildInputPayload(args) {
    if (typeof args.zip_base64 === "string" && args.zip_base64.trim().length > 0) {
        return { zip_base64: args.zip_base64.trim() };
    }
    if (Array.isArray(args.files) && args.files.length > 0) {
        return { files: args.files };
    }
    if (args.workflow && typeof args.workflow === "object" && !Array.isArray(args.workflow)) {
        return { workflow: args.workflow };
    }
    throw new InputValidationError("No workflow supplied. Pass exactly one of: workflow (Pipedream workflow JSON object), files (array of {path, text} from a project export) or zip_base64 (base64 of the Pipedream project_export ZIP).");
}
export function compactAudit(result) {
    return {
        service: result.service,
        endpoint: result.endpoint,
        api_version: result.api_version,
        generated_at: result.generated_at,
        input_format: result.input_format,
        project: result.project,
        summary: result.summary,
        workflows: (result.workflows ?? []).map((w) => ({
            id: w.id,
            name: w.name,
            file_path: w.file_path,
            inactive: w.inactive,
            signal: w.signal,
            estimate_label: w.estimate_label,
            migration_risk_score: w.migration_risk_score,
            risk_band: w.risk_band,
            risk_breakdown: w.risk_breakdown,
            estimated_hours: w.estimated_hours,
            findings_by_severity: w.findings_by_severity,
            findings: w.findings,
            checklist: w.checklist,
            step_mapping: w.step_mapping,
            counts: w.counts,
            data_store_risks: w.data_store_risks,
            file_store_risks: w.file_store_risks,
            manual_review_nodes: w.manual_review_nodes,
            data_table_schemas: w.data_table_schemas,
            manifest_warnings: w.manifest_warnings,
        })),
    };
}
export function compactConvert(result) {
    return {
        service: result.service,
        endpoint: result.endpoint,
        api_version: result.api_version,
        generated_at: result.generated_at,
        input_format: result.input_format,
        project: result.project,
        summary: result.summary,
        workflows: (result.workflows ?? []).map((w) => ({
            id: w.id,
            name: w.name,
            file_path: w.file_path,
            signal: w.signal,
            estimate_label: w.estimate_label,
            migration_risk_score: w.migration_risk_score,
            risk_band: w.risk_band,
            node_count: w.node_count,
            n8n_validation: w.n8n_validation,
            review_notes: w.review_notes,
            checklist: w.checklist,
            manual_review_nodes: w.manual_review_nodes,
            data_table_schemas: w.data_table_schemas,
            n8n_workflow: w.n8n_workflow,
        })),
    };
}
export function compactDiff(result) {
    return {
        service: result.service,
        endpoint: result.endpoint,
        api_version: result.api_version,
        generated_at: result.generated_at,
        input_format: result.input_format,
        project: result.project,
        summary: result.summary,
        workflows: (result.workflows ?? []).map((w) => ({
            id: w.id,
            name: w.name,
            source_summary: w.source_summary,
            target_summary: w.target_summary,
            mapping: w.mapping,
            mapping_counts: w.mapping_counts,
            auto_coverage_percent: w.auto_coverage_percent,
            added_nodes: w.added_nodes,
            manual_review_nodes: w.manual_review_nodes,
            n8n_validation: w.n8n_validation,
        })),
    };
}
// ---------------------------------------------------------------------------
// MCP server
// ---------------------------------------------------------------------------
