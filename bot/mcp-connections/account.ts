import { defineConnection } from "@grok/agent-sdk/connections";

/**
 * Cursor account MCP connectors (shared credentials on the signed-in host).
 *
 * Expected dashboard connectors for Ellen v1 (wire when present; skip when not):
 * - GitHub — repos, PRs, checks, diffs
 * - Atlassian / Rovo — Jira & Confluence (or use atlassian.ts local OAuth)
 * - craft-anything — stub until the dashboard name is confirmed
 * - rea — stub until the dashboard name is confirmed
 *
 * AUTH:
 * - Local: `npx --yes "@grok/agent-sdk@0.7.3" login`
 * - Hosted: connect each server from Deployed Agents
 *
 * One `cursorAccount: true` file only — extra files with the same servers
 * collide tool names. optional so validate boots before login.
 */
export default defineConnection({
  cursorAccount: true,
  advertiseTools: true,
  optional: true,
});
