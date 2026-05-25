import { ChatWindow } from "@/components/chat/chat-window";
import { ChatErrorBoundary } from "@/components/chat/error-boundary";

export default function Home() {
  return (
    <ChatErrorBoundary>
      <ChatWindow />
    </ChatErrorBoundary>
  );
}
