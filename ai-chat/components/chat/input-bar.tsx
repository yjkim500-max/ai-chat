"use client";

import { useRef, useState, KeyboardEvent } from "react";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { SendHorizonal } from "lucide-react";

const MAX_LENGTH = 4000;

type Props = {
  onSend: (text: string) => void;
  disabled?: boolean;
};

export function InputBar({ onSend, disabled }: Props) {
  const [value, setValue] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  function submit() {
    const trimmed = value.trim();
    if (!trimmed || disabled) return;
    onSend(trimmed);
    setValue("");
    requestAnimationFrame(() => {
      if (textareaRef.current) {
        textareaRef.current.style.height = "auto";
        textareaRef.current.focus();
      }
    });
  }

  function handleKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      submit();
    }
  }

  function handleChange(e: React.ChangeEvent<HTMLTextAreaElement>) {
    setValue(e.target.value);
    e.target.style.height = "auto";
    e.target.style.height = `${e.target.scrollHeight}px`;
  }

  return (
    <div className="flex gap-2 p-4 border-t bg-background items-end">
      <Textarea
        ref={textareaRef}
        value={value}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        placeholder="메시지를 입력하세요... (Shift+Enter: 줄바꿈)"
        disabled={disabled}
        maxLength={MAX_LENGTH}
        rows={1}
        className="flex-1 resize-none overflow-hidden min-h-[40px] max-h-[200px]"
      />
      <Button onClick={submit} disabled={disabled || !value.trim()} size="icon">
        <SendHorizonal className="h-4 w-4" />
      </Button>
    </div>
  );
}
