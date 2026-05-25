export type Message = { role: "user" | "assistant"; content: string };
export type ChatMessage = Message & { id: string };
