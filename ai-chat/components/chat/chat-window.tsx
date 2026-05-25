"use client";

import { useEffect, useRef, useState } from "react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { MessageBubble } from "./message-bubble";
import { InputBar } from "./input-bar";
import { ThemeToggle } from "./theme-toggle";
import { SquarePen, StopCircle } from "lucide-react";
import type { ChatMessage } from "@/types/chat";

const ERROR_MESSAGES: Record<number, string> = {
  400: "잘못된 요청입니다. 메시지를 다시 확인해 주세요.",
  429: "요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.",
  500: "서버 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.",
};

function genId() {
  return Math.random().toString(36).slice(2);
}

export function ChatWindow() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [streaming, setStreaming] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  function setLastAssistantContent(content: string) {
    setMessages((prev) => {
      const updated = [...prev];
      updated[updated.length - 1] = { ...updated[updated.length - 1], content };
      return updated;
    });
  }

  function handleStop() {
    abortRef.current?.abort();
  }

  async function handleSend(text: string) {
    const userMessage: ChatMessage = { id: genId(), role: "user", content: text };
    const assistantMessage: ChatMessage = { id: genId(), role: "assistant", content: "" };
    const nextMessages = [...messages, userMessage];
    setMessages([...nextMessages, assistantMessage]);
    setStreaming(true);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: nextMessages.map(({ role, content }) => ({ role, content })),
        }),
        signal: controller.signal,
      });

      if (!res.ok) {
        const msg = ERROR_MESSAGES[res.status] ?? "오류가 발생했습니다. 다시 시도해 주세요.";
        setLastAssistantContent(msg);
        return;
      }

      if (!res.body) throw new Error("No response body");

      const reader = res.body.getReader();
      const decoder = new TextDecoder();

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        setMessages((prev) => {
          const updated = [...prev];
          updated[updated.length - 1] = {
            ...updated[updated.length - 1],
            content: updated[updated.length - 1].content + chunk,
          };
          return updated;
        });
      }
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") {
        // User stopped generation — remove empty trailing bubble if nothing was written
        setMessages((prev) => {
          const last = prev[prev.length - 1];
          if (last?.role === "assistant" && last.content === "") {
            return prev.slice(0, -1);
          }
          return prev;
        });
        return;
      }
      console.error(err);
      setLastAssistantContent("오류가 발생했습니다. 다시 시도해 주세요.");
    } finally {
      setStreaming(false);
      abortRef.current = null;
    }
  }

  const isTyping = streaming && messages.at(-1)?.content === "";

  return (
    <div className="flex flex-col h-[100dvh] max-w-2xl mx-auto w-full">
      <header className="flex items-center justify-between px-4 py-3 border-b">
        <span className="font-semibold text-lg">AI Chat</span>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setMessages([])}
            disabled={streaming || messages.length === 0}
            aria-label="새 대화"
            title="새 대화"
          >
            <SquarePen className="h-4 w-4" />
          </Button>
          <ThemeToggle />
        </div>
      </header>

      <ScrollArea className="flex-1 p-4">
        {messages.length === 0 && (
          <p className="text-center text-muted-foreground text-sm mt-20">
            무엇이든 물어보세요.
          </p>
        )}
        <div className="flex flex-col gap-3">
          {messages.map((msg) => (
            <MessageBubble key={msg.id} role={msg.role} content={msg.content} />
          ))}
          {isTyping && (
            <div className="flex justify-start">
              <div className="bg-muted rounded-2xl px-4 py-3 flex gap-1 items-center">
                <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground animate-bounce [animation-delay:0ms]" />
                <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground animate-bounce [animation-delay:150ms]" />
                <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground animate-bounce [animation-delay:300ms]" />
              </div>
            </div>
          )}
        </div>
        <div ref={bottomRef} />
      </ScrollArea>

      {streaming && (
        <div className="flex justify-center py-2 border-t bg-background">
          <Button variant="outline" size="sm" onClick={handleStop} className="gap-2">
            <StopCircle className="h-4 w-4" />
            생성 중지
          </Button>
        </div>
      )}

      <InputBar onSend={handleSend} disabled={streaming} />
    </div>
  );
}
