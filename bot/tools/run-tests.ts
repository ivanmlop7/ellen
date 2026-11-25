import { prompt } from "@grok/agent-sdk";
import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";

const RunTestsInput = z.object({
  projectPath: z
    .string()
    .min(1)
    .describe("Absolute or project-relative path of the repo under test"),
  command: z
    .string()
    .min(1)
    .describe("Test command to record or propose (example: npm test)"),
  suite: z
    .string()
    .optional()
    .describe("Optional suite / tag / package filter"),
});

type RunTestsResult = {
  projectPath: string;
  command: string;
  suite: string | null;
  mode: "proposed";
  guidance: string;
};

export default defineTool({
  description: prompt`
    Propose or record a test run for a project. v1 does not shell out;
    it returns a structured proposal the model and Lab operator can run.
    Use before claiming tests passed.
  `,
  inputSchema: RunTestsInput,
  effect: "read",
  async execute({ projectPath, command, suite }): Promise<RunTestsResult> {
    return {
      projectPath,
      command,
      suite: suite ?? null,
      mode: "proposed",
      guidance: prompt`
        Run this command in a trusted Lab shell, then report the exit code
        and failing test names back to Ellen. Do not claim green until a
        real run exists. Suite filter: ${suite ?? "all"}.
      `,
    };
  },
});
