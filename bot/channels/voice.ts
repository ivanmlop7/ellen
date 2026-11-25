import { defineChannel, POST } from "@grok/agent-sdk/channels";
import * as z from "zod/v4";

/**
 * Minimal voice-front channel. Avatar STT posts transcripts here.
 * Playground HTTP remains the debug surface; this route is for the Lab front.
 */
export default defineChannel({
  routes: [
    POST("/utterance", {
      description: "Accept a voice transcript from the Lab avatar front",
      bodySchema: z.object({
        text: z.string().min(1),
        conversationId: z.string().min(1).optional(),
      }),
      handler: async (_request, { send, waitUntil, body }) => {
        waitUntil(
          send(body.text, {
            continuationToken: body.conversationId
              ? `voice:${body.conversationId}`
              : undefined,
            title: "Ellen voice",
          }),
        );
        return new Response(null, { status: 202 });
      },
    }),
  ],
});
