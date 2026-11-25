import { prompt } from "@grok/agent-sdk";
import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";

const RecallInput = z.object({
  key: z
    .string()
    .min(1)
    .max(200)
    .describe("Key previously passed to remember (with or without ellen: prefix)"),
  scope: z
    .enum(["session", "agent", "auto"])
    .default("auto")
    .describe("Where to look; auto tries session then agent"),
});

type RecallHit = {
  found: true;
  key: string;
  value: string;
  storedAt: string | null;
  scope: string;
};

type RecallMiss = {
  found: false;
  tried: string[];
};

export default defineTool({
  description: prompt`
    Recall a lab QA fact stored with remember. Returns found=false when
    missing — do not invent a substitute.
  `,
  inputSchema: RecallInput,
  effect: "read",
  async execute({ key, scope }, ctx): Promise<RecallHit | RecallMiss> {
    const candidates: string[] = [];
    if (key.startsWith("ellen:")) {
      candidates.push(key);
    } else if (scope === "session") {
      candidates.push(`ellen:session:${ctx.session.id}:${key}`);
    } else if (scope === "agent") {
      candidates.push(`ellen:agent:${key}`);
    } else {
      candidates.push(
        `ellen:session:${ctx.session.id}:${key}`,
        `ellen:agent:${key}`,
      );
    }

    for (const kvKey of candidates) {
      const entry = await ctx.host.kv.get(kvKey);
      if (entry && typeof entry === "object" && entry !== null && "value" in entry) {
        const record = entry as { value?: unknown; storedAt?: unknown; scope?: unknown };
        return {
          found: true,
          key: kvKey,
          value: String(record.value ?? ""),
          storedAt: typeof record.storedAt === "string" ? record.storedAt : null,
          scope: typeof record.scope === "string" ? record.scope : "unknown",
        };
      }
    }

    return { found: false, tried: candidates };
  },
});
