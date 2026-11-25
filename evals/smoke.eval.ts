import { defineEval } from "@grok/agent-sdk/evals";

export default defineEval({
  tags: ["smoke"],
  description: "PR analysis smoke: model calls analyze-pr on a fixture ref.",
  async test(t) {
    await t.send(
      'Use the analyze-pr tool on the fixture pull request acme/checkout#42 with focus "tests". Do not invent CI results.',
    );
    t.succeeded();
    t.calledTool("analyze-pr");
  },
});
