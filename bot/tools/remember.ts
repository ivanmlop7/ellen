import { prompt } from "@grok/agent-sdk";
import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";

const RememberInput = z.object({
  key: z
    .string()
    .min(1)
    .max(200)
    .describe("Stable key, e.g. lab/phainon/flaky-e2e or qa/owners"),
  value: z.string().min(1).describe("Fact or note to store"),
  scope: z
    .enum(["session", "agent"])
    .default("agent")
    .describe("session = this chat only; agent = shared across sessions"),
});

type RememberResult = {
  ok: true;
  key: string;
  scope: "session" | "agent";
  storedAt: string;
};

export default defineTool({
  description: prompt`
    Store a durable lab QA fact for later recall. Prefer short factual
    notes (owners, flaky suites, deploy caveats). Uses host kv.
  `,
  inputSchema: RememberInput,
  effect: "idempotent",
  async execute({ key, value, scope }, ctx): Promise<RememberResult> {
    const storedAt = new Date().toISOString();
    const kvKey =
      scope === "session" ? `ellen:session:${ctx.session.id}:${key}` : `ellen:agent:${key}`;
    await ctx.host.kv.put(kvKey, { value, storedAt, key, scope });
    return { ok: true, key: kvKey, scope, storedAt };
  },
});
