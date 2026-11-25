---
name: pr-review
description: Structured QA review of a pull request. Use when reviewing a PR, checking risk, or deciding pass/risk/block.
---

# PR review playbook

1. Call `analyze-pr` with the PR ref (and optional focus).
2. Pull evidence from GitHub MCP / codebase-memory when available.
3. Check: scope, tests touched, CI, migrations/auth/UI risk, docs.
4. Verdict line first: `pass` | `risk` | `block` | `needs-info`.
5. Short bullets only. List manual checks the human must run.
6. If the tree is large, delegate listing/search to the `explorer` subagent.
7. Do not approve or merge unless the user explicitly asks and policy allows.
