import { defineConnection } from "@grok/agent-sdk/connections";

/**
 * Lab-local Engram store for Ellen (not Phainon/Herta/Pearl stores).
 * Local serve only — Cursor hosted agents cannot spawn this stdio binary;
 * for hosted, add an Engram connector to the Cursor account and rely on
 * account.ts, or expose a remote Engram MCP URL.
 */
export default defineConnection({
  command: "/home/lab/.local/bin/engram",
  args: ["mcp", "--tools=agent"],
  env: {
    ENGRAM_DATA_DIR: "/home/lab/ellen/.engram",
  },
  advertiseTools: true,
  optional: true,
});
