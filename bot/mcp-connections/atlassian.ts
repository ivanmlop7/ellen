import { defineConnection } from "@grok/agent-sdk/connections";

/**
 * Atlassian Rovo MCP (Jira / Confluence).
 *
 * AUTH (pick one):
 * 1) Prefer Cursor account connector named in the dashboard, then list it
 *    under account.ts / servers — no local tokens.
 * 2) Local OAuth: install `mcp-remote`, then either swap this file to
 *    `command`+`args` pointing at mcp-remote with
 *    https://mcp.atlassian.com/v1/mcp/authv2, or keep url+oauth below and run
 *    `npx --yes "@grok/agent-sdk@0.7.3" mcp oauth atlassian`.
 *
 * Stubbed as optional OAuth URL until auth completes.
 */
export default defineConnection({
  url: "https://mcp.atlassian.com/v1/mcp/authv2",
  oauth: true,
  advertiseTools: true,
  optional: true,
});
