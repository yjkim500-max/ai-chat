import { Agent } from "@mastra/core/agent";
import { google } from "@ai-sdk/google";

export const chatAgent = new Agent({
  id: "chat-agent",
  name: "chat-agent",
  instructions: `당신은 친절하고 유능한 AI 어시스턴트입니다.
- 한국어로 질문받으면 한국어로, 영어로 질문받으면 영어로 답변하세요.
- 답변은 명확하고 간결하게 작성하세요.
- 코드는 반드시 코드 블록(\`\`\`)으로 감싸서 제공하세요.
- 모르는 내용은 모른다고 솔직하게 말하세요.`,
  // 토큰 제한: @ai-sdk/google v3는 google() 두 번째 인자 미지원
  // streamText 레벨에서 maxTokens 옵션으로 설정 필요 (향후 적용)
  // context: stream() 호출 시 CoreMessage[] 로 이전 대화 기록 전달 (lib/hono/app.ts 참고)
  model: google("gemini-2.5-flash"),
});
