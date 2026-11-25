---
name: test-plan
description: Build a focused test plan from a change set or project. Use for what to test, regression scope, or which suites to run.
---

# Test plan playbook

1. Clarify the change surface (PR, paths, or feature).
2. Call `run-tests` with a concrete command proposal for the project.
3. Split checks: unit · integration · e2e · manual smoke.
4. Prefer the smallest suite that covers the risk.
5. Call out missing coverage; do not invent green results.
6. `remember` lab-specific flaky suites or required env when you learn them.
