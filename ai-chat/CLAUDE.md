# AI Chat — Project Specification

## 프로젝트 개요

범용 AI 챗봇 웹 애플리케이션. 별도 로그인 없이 누구나 사용할 수 있으며, 세션 동안 대화 기록을 유지한다.

## 기술 스택

| 레이어 | 기술 |
|--------|------|
| 프레임워크 | Next.js (App Router) |
| API 서버 | Hono (Next.js Route Handler 내에 마운트) |
| 데이터베이스 | MongoDB (Atlas 권장) |
| ORM | Prisma (MongoDB connector) |
| AI 에이전트 | Mastra |
| AI 모델 | Google Gemini 2.0 Flash (`gemini-2.5-flash`) |
| UI 컴포넌트 | shadcn/ui |
| 스타일링 | Tailwind CSS |
| 배포 | Google Cloud Run (Docker 컨테이너) |

## 아키텍처

```
app/
├── (chat)/
│   └── page.tsx          # 메인 채팅 UI
├── api/
│   └── [[...route]]/
│       └── route.ts      # Hono 앱 마운트 (GET/POST 위임)
lib/
├── mastra/
│   ├── index.ts          # Mastra 인스턴스 초기화
│   └── agents/
│       └── chat.ts       # 채팅 에이전트 정의
├── hono/
│   └── app.ts            # Hono 라우터 정의
prisma/
└── schema.prisma         # MongoDB 스키마 (datasource provider = "mongodb")
components/
├── chat/
│   ├── chat-window.tsx   # 대화 창
│   ├── message-bubble.tsx
│   └── input-bar.tsx
```

## 핵심 기능

- **채팅 UI**: 사용자 메시지 입력 → AI 응답 표시
- **스트리밍 응답**: AI 응답을 실시간으로 한 글자씩 표시 (SSE / ReadableStream)
- **마크다운 렌더링**: 코드 블록, 볼드, 리스트 등 마크다운 포맷 지원
- **세션 히스토리**: 페이지를 벗어나지 않는 한 대화 기록 유지 (서버/DB 저장 없음)
- **익명 사용**: 로그인/인증 불필요

## 개발 명령어

```bash
# 의존성 설치
npm install

# 개발 서버 실행
npm run dev

# 빌드
npm run build

# Docker 이미지 빌드
docker build -t ai-chat .

# Cloud Run 배포
gcloud run deploy ai-chat \
  --image gcr.io/<PROJECT_ID>/ai-chat \
  --platform managed \
  --region asia-northeast3 \
  --allow-unauthenticated
```

## 환경 변수

```env
GOOGLE_GENERATIVE_AI_API_KEY=   # Google AI Studio API 키
DATABASE_URL=                   # MongoDB 연결 문자열 (예: mongodb+srv://...)
```

## 구현 규칙

- Hono 라우터는 `app/api/[[...route]]/route.ts`에서 Next.js `GET`/`POST` 핸들러로 위임한다.
- Mastra 에이전트는 `lib/mastra/agents/`에 정의하고 Hono 라우터에서 호출한다.
- 스트리밍은 Mastra의 `stream()` 메서드와 Hono의 `streamSSE` 또는 `streamText`를 사용한다.
- 모든 컴포넌트는 shadcn/ui 기반으로 작성하고, 커스텀 스타일은 Tailwind 유틸리티 클래스로만 처리한다.
- `'use client'` 지시어는 필요한 컴포넌트에만 최소한으로 사용한다.
- 서버 컴포넌트에서는 직접 AI API를 호출하지 않는다 — 반드시 API Route를 통한다.
- Prisma 스키마의 `datasource` provider는 반드시 `"mongodb"`로 설정하고, `_id` 필드는 `@map("_id")`와 `@db.ObjectId`를 사용한다.

## 배포 참고사항

- Cloud Run은 컨테이너리스 배포를 위해 `Dockerfile`이 필요하다.
- `PORT` 환경 변수를 반드시 `process.env.PORT`로 바인딩한다 (Cloud Run 기본값 `8080`).
- Next.js `output: 'standalone'` 모드를 사용해 이미지 크기를 최소화한다.
