import { prompt } from "@grok/agent-sdk";
import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";

const PrRef = z.object({
  pr: z
    .string()
    .min(1)
    .describe("PR URL or owner/repo#number (example: acme/app#42)"),
  focus: z
    .string()
    .optional()
    .describe("Optional focus: auth, tests, migrations, UI, etc."),
});

type AnalyzePrResult = {
  pr: string;
  focus: string | null;
  status: "needs_evidence";
  checklist: string[];
  notes: string;
};

export default defineTool({
  description: prompt`
    Analyze a pull request for QA risk. Call this before approving or
    writing a review. Returns a structured checklist the model fills from
    MCP/GitHub evidence — does not invent CI results.
  `,
  inputSchema: PrRef,
  effect: "read",
  async execute({ pr, focus }): Promise<AnalyzePrResult> {
    return {
      pr,
      focus: focus ?? null,
      status: "needs_evidence",
      checklist: [
        "diff_scope",
        "tests_touched",
        "ci_status",
        "risk_areas",
        "manual_checks",
      ],
      notes: prompt`
        Gather evidence via GitHub MCP or codebase-memory next.
        Fill each checklist item; do not invent pass/fail.
        Focus: ${focus ?? "general QA"}.
      `,
    };
  },
});
