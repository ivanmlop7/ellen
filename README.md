# Ellen

QA assistant on Agent SDK. Hosted brain on Cursor. Voice + avatar front on Lab.

## What the agent does

- Reviews projects and pull requests with a structured QA checklist.
- Proposes test commands and test plans for a change set.
- Stores and recalls lab facts with `remember` / `recall`.
- Uses MCP connectors (GitHub, Atlassian, codebase-memory, engram) when available.
- Speaks through the Lab avatar front; playground HTTP is for debug.

## Model mapping (Auto)

`bot/agent.ts` does not pin a model id. Local harness uses SDK
`DEFAULT_MODEL` (`grok-4.7`, high reasoning, fast). On Cursor hosting, use
dashboard Auto / team default. Pin an id only if the SDK requires it.

## MCP OAuth (deferred)

Atlassian host OAuth and dashboard account connectors (GitHub, Atlassian,
craft-anything, rea, `user-Finance-xai`, …) are optional for local smoke.
`account.ts` / `atlassian.ts` stay `optional: true`, so a model turn can
succeed with authored tools only while those Connect flows wait. Finish
auth later via `mcp oauth atlassian` (+ `ssh -L 8787` from the laptop) and
https://cursor.com/dashboard/integrations — see `bot/lib/mcp-auth-notes.md`.

## Test it locally

1. Sign in once: `npx --yes "@grok/agent-sdk@0.7.3" login`
2. After login, enable Cursor account MCP:

```bash
cp /home/lab/ellen/bot/lib/account.connection.example.ts /home/lab/ellen/bot/mcp-connections/account.ts
```

3. Validate:

```bash
cd /home/lab/ellen
npx --yes "@grok/agent-sdk@0.7.3" validate --dir .
npx --yes "@grok/agent-sdk@0.7.3" info --dir . --json
npm run check
npx --yes "@grok/agent-sdk@0.7.3" tool call analyze-pr --dir . --input '{"pr":"acme/checkout#42","focus":"tests"}'
npx --yes "@grok/agent-sdk@0.7.3" eval --dir . --list
```

4. One model turn:

```bash
npx --yes "@grok/agent-sdk@0.7.3" run --dir . --message 'Use analyze-pr on acme/checkout#42 with focus tests.'
```

5. Playground:

```bash
npx --yes "@grok/agent-sdk@0.7.3" serve --dir . --mode single --dev
# open http://127.0.0.1:3000/playground
```

6. Avatar VTuber (`ellen-vibe.vrm` CC0 base + restyle Lab; no ZZZ IP):

```bash
/home/lab/ellen/avatar/start.sh
# abre http://127.0.0.1:8788/
```

Licencia / disclaimer: `avatar/models/LICENSE.md`.

7. Smoke eval (needs credential):

```bash
npx --yes "@grok/agent-sdk@0.7.3" eval --dir .
```

## Deploy it

Do this in your own terminal. The first deploy prints an alias token one time.

1. If `/home/lab/ellen` is not a git repository, create one and add a remote.
2. Commit the project and push it to a branch.
3. Run `npx --yes "@grok/agent-sdk@0.7.3" validate --dir /home/lab/ellen`.
4. Run `npx --yes "@grok/agent-sdk@0.7.3" deploy --dir /home/lab/ellen --dry-run`.
5. Run `npx --yes "@grok/agent-sdk@0.7.3" deploy --dir /home/lab/ellen`.
6. Save the alias token in a password manager.
7. Connect MCP servers from Deployed Agents (GitHub, Atlassian, etc.).
8. Run `npx --yes "@grok/agent-sdk@0.7.3" session create --slug ellen --message "ping" --wait`.
9. Manage the agent at https://cursor.com/dashboard/deployed-agents.

Lab stdio MCP (`engram`, `codebase-memory`) does not run on Cursor hosting.
Use account connectors or remote URLs after deploy.
