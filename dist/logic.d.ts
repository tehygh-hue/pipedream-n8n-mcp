/**
 * Pure, network-free helpers for @tehygh/pipedream-n8n-mcp
 * (request payload building and compact response shaping).
 * Kept in a separate module so they can be unit-tested without starting the server.
 */
export declare class InputValidationError extends Error {
    constructor(message: string);
}
export interface WorkflowInputArgs {
    workflow?: Record<string, unknown>;
    files?: Array<{
        path: string;
        text: string;
    }>;
    zip_base64?: string;
}
export declare function buildInputPayload(args: WorkflowInputArgs): Record<string, unknown>;
export type Json = Record<string, any>;
export declare function compactAudit(result: Json): Json;
export declare function compactConvert(result: Json): Json;
export declare function compactDiff(result: Json): Json;
