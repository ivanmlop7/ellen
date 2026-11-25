# ellen

Agent SDK QA assistant (`@grok/agent-sdk`). Served agent prompt:
`bot/instructions.md`.

## Identity

- Slug / name: `ellen`
- Role: QA (projects, PRs, testing, lab memory)
- Model: **Auto** — `bot/agent.ts` omits `model`. Local harness fills
  `DEFAULT_MODEL` (`grok-4.7`, reasoning_effort=high, fast=true). Hosted:
  use Cursor dashboard Auto / team default; pin an id only if required.
- Deploy: Cursor hosted agent + Lab voice/avatar front (`avatar/`)
- Location: `/home/lab/ellen` (outside monorepos)

## Loop

```bash
npx --yes "@grok/agent-sdk@0.7.3" validate --dir /home/lab/ellen
npx --yes "@grok/agent-sdk@0.7.3" info --dir /home/lab/ellen --json
npx --yes "@grok/agent-sdk@0.7.3" tool call analyze-pr --dir /home/lab/ellen --input '{"pr":"acme/checkout#42","focus":"tests"}'
npx --yes "@grok/agent-sdk@0.7.3" eval --dir /home/lab/ellen --list
npm run check
```

Model turns need a Cursor credential (`login` or `CURSOR_API_KEY`).

## Layout

- Tools: `analyze-pr`, `run-tests`, `remember`, `recall`
- Skills: `pr-review`, `test-plan`
- Subagent: `explorer`
- MCP: `engram`, `codebase-memory`, `atlassian`; enable `account.ts` from `bot/lib/account.connection.example.ts` after login (see `bot/lib/mcp-auth-notes.md`)
- Channel: `voice` (avatar transcripts); playground HTTP is built-in
- Front: `avatar/` (static)

## Do not

- `npm install` this project inside a pnpm/yarn workspace
- Deploy or push unless the operator asks (alias token is one-time)
- Mix Engram data dirs with Phainon / Herta / Pearl
