# Ellen MCP auth notes (not discovered)

Updated after login (2026-11-25). Detail: Project store `internal/ellen-mcp-setup.md`.

| Connector | Wire | Status |
| --- | --- | --- |
| Cursor account | `bot/mcp-connections/account.ts` live | Login OK. Serve preflight saw `user-Finance-xai` needsAuth. Connect at https://cursor.com/dashboard/integrations (not IDE Settings). `mcp oauth account` unsupported for v2 — use dashboard / Deployed Agents |
| GitHub / craft-anything / rea | Via `account.ts` (`servers: "*"`) | Enable at dashboard/integrations; exact ids may be `user-…` |
| Atlassian | `atlassian.ts` host OAuth **and/or** account connector | Host OAuth: `mcp oauth atlassian` + browser; callback `http://localhost:8787/callback` → use `ssh -L 8787:127.0.0.1:8787` from laptop |
| codebase-memory | Local stdio | OK — no OAuth |
| engram | Local stdio → `/home/lab/ellen/.engram` | OK — no OAuth |

Hosted Cursor cannot run Lab stdio binaries (`engram`, `codebase-memory`). For deploy, prefer account connectors or remote URLs.
