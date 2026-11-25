import { defineAgent } from "@grok/agent-sdk";

/**
 * Model: Auto (user choice).
 * Do not hard-pin a model id here. When `model` is omitted, `@grok/agent-sdk`
 * fills DEFAULT_MODEL for the local harness (currently `grok-4.7` with
 * reasoning_effort=high, fast=true). On Cursor hosted agents, prefer the
 * dashboard Auto / team default; pin only if the SDK or hosting requires it.
 */
export default defineAgent({});
