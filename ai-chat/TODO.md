# AI Chat — 실행 계획

## 진행 현황 요약

| 레이어 | 상태 |
|--------|------|
| Next.js 스캐폴딩 | ✅ 완료 |
| shadcn/ui + Tailwind | ✅ 완료 |
| Hono API route (`/api/chat`) | ✅ 완료 |
| Mastra + Gemini 2.0 Flash 에이전트 | ✅ 완료 |
| 스트리밍 채팅 UI | ✅ 완료 |
| 마크다운 렌더링 | ✅ 완료 |
| 세션 인메모리 히스토리 | ✅ 완료 |
| Prisma / MongoDB 연동 | ✅ 완료 |
| Docker / Cloud Run 배포 | ✅ 완료 (GCP 설정·배포는 사용자 직접 진행) |

---

## Phase 1 — 로컬 실행 완성 ✅

### 1-1. 환경 변수 설정
- [ ] `.env.local`에 `GOOGLE_GENERATIVE_AI_API_KEY` 값 입력
  - Google AI Studio(aistudio.google.com)에서 발급
- [ ] `.env.local`에 `DATABASE_URL` 값 입력
  - MongoDB Atlas 클러스터 생성 후 연결 문자열 입력

> ⚠️ 위 두 항목은 사용자가 직접 API 키를 발급·입력해야 합니다.

### 1-2. Prisma + MongoDB 초기화
- [x] `npx prisma init --datasource-provider mongodb` 실행
  - > Prisma 7은 MongoDB 어댑터 미지원으로 v6으로 다운그레이드 (`prisma@6`, `@prisma/client@6`)
- [x] `prisma/schema.prisma` 작성 (datasource provider = "mongodb")
- [x] `npx prisma generate` 실행하여 클라이언트 생성
- [x] `lib/db.ts` 작성 — Prisma 싱글턴 클라이언트 export

### 1-3. API 안정성
- [x] `lib/hono/app.ts` — 요청 바디 유효성 검사 추가 (messages 배열 비어있는 경우 처리)
- [x] `lib/hono/app.ts` — 스트리밍 중 에러 시 에러 메시지 스트림 전송 (Hono 3번째 인자 error handler)
- [x] `components/chat/chat-window.tsx` — API 에러 응답 코드별 사용자 메시지 분기 (400/429/500)

### 1-4. UI 개선
- [x] 스트리밍 중 "..." 타이핑 인디케이터 표시 (bounce 애니메이션 3점)
- [x] "새 대화" 버튼 추가 — 히스토리 초기화 (`SquarePen` 아이콘)
- [x] 모바일 뷰포트 대응 (`h-[100dvh]` 적용)
- [x] 다크 모드 토글 버튼 추가 (`next-themes` + `ThemeToggle` 컴포넌트)

---

## Phase 2 — 품질 향상 ✅

### 2-1. 코드 품질
- [x] `app/layout.tsx` — 메타데이터(title, description) 설정 (Phase 1에서 완료)
- [x] `components/chat/error-boundary.tsx` — React Error Boundary 추가 (`ChatErrorBoundary` 클래스 컴포넌트, `app/page.tsx`에 적용)
- [x] ESLint 경고 0건 확인 (`npm run lint`)
  - `theme-toggle.tsx` `set-state-in-effect` 오류 수정: `useEffect` + `mounted` 상태 제거 → CSS `dark:` 클래스 전환 방식으로 리팩터링
- [x] `tsconfig.json` — `strict: true` 이미 활성화 확인, 타입 오류 0건

### 2-2. Mastra 에이전트 고도화
- [x] `lib/mastra/agents/chat.ts` — 한국어/영어 자동 대응 시스템 프롬프트 추가
- [x] 에이전트 응답 길이/토큰 제한 옵션 검토
  - `@ai-sdk/google` v3에서 `google()` 두 번째 인자 미지원 확인
  - 향후 `streamText` 레벨 `maxTokens` 옵션으로 적용 예정 (코드 주석에 명시)
- [x] 대화 컨텍스트 전달 방식 검증: Mastra `stream()` `context` 옵션(`CoreMessage[]`) 공식 지원 확인

---

## Phase 3 — 배포 준비 (Cloud Run) ✅

### 3-1. Next.js 빌드 설정
- [x] `next.config.ts` — `output: 'standalone'` 추가 + Prisma 바이너리 `outputFileTracingIncludes` 포함
- [x] `npm run build` 성공 확인 (타입 오류 0건, 정적 페이지 4개 생성)

### 3-2. Dockerfile 작성
- [x] 루트에 `Dockerfile` 작성
  - 3단계 멀티스테이지 빌드 (deps → builder → runner)
  - `node:22-alpine` 베이스 이미지
  - `prisma generate` 빌드 단계 포함
  - `PORT=8080`, `HOSTNAME=0.0.0.0` Cloud Run 호환 설정
  - `nextjs` 비루트 사용자로 실행 (보안)
- [x] `.dockerignore` 작성 (node_modules, .next/cache, .env* 제외)
- [ ] `docker build` 로컬 테스트
  - > ⚠️ 로컬에 Docker 미설치 — Docker Desktop 설치 후 `docker build -t ai-chat .` 실행

### 3-3. Google Cloud 설정
> ⚠️ 아래 항목은 GCP 콘솔/CLI 접근이 필요합니다. 사용자가 직접 진행하세요.
- [ ] GCP 프로젝트 생성 / 선택
- [ ] Artifact Registry 저장소 생성
- [ ] Cloud Run 서비스 생성 (리전: `asia-northeast3` 권장)
- [ ] Cloud Run 환경 변수에 `GOOGLE_GENERATIVE_AI_API_KEY`, `DATABASE_URL` 등록

### 3-4. 배포 실행
> ⚠️ `gcloud` CLI 로그인 및 GCP 프로젝트 설정 후 진행하세요.
- [ ] `docker build` → `docker push` → `gcloud run deploy`
- [ ] 배포된 URL에서 동작 확인

---

## Phase 4 — 코드 리뷰에서 발견된 미완성 구현 및 버그

> 앱 실행·테스트 중 코드 전수 검토를 통해 발견된 항목입니다.

### 4-1. 🔴 치명 버그

- [x] **`@tailwindcss/typography` 미설치**
  - `components/chat/message-bubble.tsx`에서 `prose prose-sm dark:prose-invert` 클래스 사용 중
  - 플러그인이 없으면 마크다운 렌더링이 완전히 무스타일 (코드블록, 헤딩, 리스트 등)
  - 수정: `npm install @tailwindcss/typography` 후 `globals.css`에 `@plugin "@tailwindcss/typography"` 추가

### 4-2. 🟠 높음 — 동작 버그

- [x] **`key={i}` 인덱스 키 사용** (`chat-window.tsx:110`)
  - 스트리밍 중 메시지 배열이 변경될 때 React가 컴포넌트를 잘못 재사용할 수 있음
  - 수정: `Message` 타입에 `id` 필드 추가, `crypto.randomUUID()` 또는 `Date.now()` 기반 고유 키 사용

- [x] **`AbortController` 미사용** (`chat-window.tsx:43`)
  - "새 대화" 버튼 클릭 시 이전 스트리밍 fetch가 백그라운드에서 계속 실행됨
  - 수정: `useRef<AbortController>`로 관리, 새 요청 시작 전 이전 컨트롤러 `abort()` 호출

- [x] **빈 어시스턴트 말풍선 잔존** (`chat-window.tsx:39`)
  - 스트리밍이 에러 없이 종료됐지만 응답이 없을 때 빈 말풍선(`content: ""`)이 그대로 남음
  - 수정: `finally` 블록에서 마지막 메시지 content가 `""` 이면 해당 메시지 제거

- [x] **Moon 아이콘 위치 이탈** (`theme-toggle.tsx:19`)
  - `absolute` 포지셔닝인데 부모 `<Button>`에 `relative`가 없어 아이콘이 뷰포트 기준으로 위치할 수 있음
  - 수정: `<Button>` 래퍼에 `relative overflow-hidden` 추가 또는 `<span className="relative">` 로 감싸기

- [x] **메타데이터 description 오류** (`app/layout.tsx:17`)
  - `"Gemini 2.0 Flash 기반 범용 AI 챗봇"` → 실제 사용 모델은 `gemini-2.5-flash`
  - 수정: `"Gemini 2.5 Flash 기반 범용 AI 챗봇"`으로 변경

### 4-3. 🟡 중간 — 기능 개선

- [x] **`<Input>` → `<Textarea>` 교체** (`components/chat/input-bar.tsx`)
  - 단일행 `<input>` 사용으로 Shift+Enter 줄바꿈 불가 (일반 채팅 UX와 다름)
  - 수정: shadcn `Textarea` 컴포넌트로 교체, 자동 높이 조절(`auto-resize`) 적용
  - Enter = 전송, Shift+Enter = 줄바꿈으로 동작 유지

- [x] **메시지 개별 유효성 검사 추가** (`lib/hono/app.ts`)
  - 현재 배열 존재 여부만 확인, 각 메시지의 `role`/`content` 형식 미검증
  - 수정: 각 메시지에 대해 `role`이 `"user"` 또는 `"assistant"`인지, `content`가 비어있지 않은지 확인
  - 마지막 메시지 `role`이 반드시 `"user"`인지 검증

- [x] **`Message` 타입 중복 정의 제거**
  - `lib/hono/app.ts`와 `components/chat/chat-window.tsx` 각각에 동일한 타입 정의
  - 수정: `types/chat.ts` 공유 타입 파일 생성 후 양쪽에서 import

- [x] **`Mastra` 인스턴스 데드 코드** (`lib/mastra/index.ts`)
  - `mastra` 인스턴스를 생성하지만 API 라우트는 `chatAgent`를 직접 import해서 사용
  - 수정: `lib/hono/app.ts`를 `mastra.getAgent('chat-agent')`를 통해 에이전트를 가져오도록 변경하거나, `lib/mastra/index.ts` 파일을 제거하고 에이전트 직접 import 방식 유지

### 4-4. 🔵 낮음 — 보완 사항

- [x] **스트리밍 중 "생성 중지" 버튼** (`chat-window.tsx`)
  - 현재 스트리밍 중에는 입력만 막고, 진행 중인 생성을 멈출 방법이 없음
  - 수정: `AbortController` 구현과 연계하여 헤더에 "중지" 버튼 추가

- [x] **메시지 최대 길이 제한**
  - 클라이언트: `input-bar`에서 최대 글자 수 제한 (예: 4000자)
  - 서버: `lib/hono/app.ts`에서 전체 `messages` 배열 크기 제한 (무제한 토큰 소비 방지)

- [x] **헬스체크 엔드포인트 추가** (`lib/hono/app.ts`)
  - Cloud Run 배포 시 `GET /api/health` → `{ status: "ok" }` 엔드포인트 필요
  - Dockerfile에 `HEALTHCHECK` 지시문 추가

- [x] **`.env.example` 파일 생성**
  - `.dockerignore`에서 참조하지만 파일이 없음
  - 신규 개발자 온보딩을 위한 환경 변수 템플릿 제공

---

## 참고 명령어

```bash
# Prisma 클라이언트 재생성
npx prisma generate

# 로컬 개발 서버
npm run dev

# 프로덕션 빌드 확인
npm run build && npm run start

# Docker 로컬 테스트
docker build -t ai-chat .
docker run -p 3000:8080 --env-file .env.local ai-chat

# Cloud Run 배포
gcloud run deploy ai-chat \
  --image gcr.io/<PROJECT_ID>/ai-chat \
  --platform managed \
  --region asia-northeast3 \
  --allow-unauthenticated
```
