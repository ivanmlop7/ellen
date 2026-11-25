import { defineConnection } from "@grok/agent-sdk/connections";

/**
 * Lab codebase-memory MCP (graph / search over indexed repos).
 * Local serve only. Hosted: wire via Cursor account connector if available.
 */
export default defineConnection({
  command: "/home/lab/.local/bin/codebase-memory-mcp",
  advertiseTools: true,
  optional: true,
});
