import { Hono } from "hono";
import { stream } from "hono/streaming";
import { chatAgent } from "@/lib/mastra/agents/chat";
import type { Message } from "@/types/chat";

const MAX_MESSAGES = 100;
const MAX_CONTENT_LENGTH = 4000;

const app = new Hono().basePath("/api");

app.get("/health", (c) => c.json({ status: "ok" }));

app.post("/chat", async (c) => {
  let messages: Message[];

  try {
    const body = await c.req.json<{ messages: Message[] }>();
    messages = body?.messages;
  } catch {
    return c.json({ error: "요청 형식이 올바르지 않습니다." }, 400);
  }

  if (!Array.isArray(messages) || messages.length === 0) {
    return c.json({ error: "messages 배열이 비어있습니다." }, 400);
  }

  if (messages.length > MAX_MESSAGES) {
    return c.json({ error: `메시지는 최대 ${MAX_MESSAGES}개까지 허용됩니다.` }, 400);
  }

  for (const msg of messages) {
    if (msg.role !== "user" && msg.role !== "assistant") {
      return c.json({ error: "올바르지 않은 메시지 role입니다." }, 400);
    }
    if (typeof msg.content !== "string" || msg.content.trim() === "") {
      return c.json({ error: "메시지 content가 비어있습니다." }, 400);
    }
    if (msg.content.length > MAX_CONTENT_LENGTH) {
      return c.json({ error: `메시지는 최대 ${MAX_CONTENT_LENGTH}자까지 허용됩니다.` }, 400);
    }
  }

  if (messages[messages.length - 1].role !== "user") {
    return c.json({ error: "마지막 메시지는 user여야 합니다." }, 400);
  }

  return stream(
    c,
    async (s) => {
      const result = await chatAgent.stream(
        messages[messages.length - 1].content,
        { context: messages.slice(0, -1) }
      );

      for await (const chunk of result.textStream) {
        await s.write(chunk);
      }
    },
    async (err, s) => {
      console.error("Stream error:", err);
      await s.writeln("\n\n[스트리밍 중 오류가 발생했습니다.]");
    }
  );
});

export default app;
