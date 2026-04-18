# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 필수 참조 문서

작업 시작 전 반드시 아래 문서를 읽고 현재 상태를 파악한다:

1. **[prd.md](prd.md)** — 제품 요구사항 정의서. 기능 명세, 비즈니스 규칙, API 스펙의 원본이다.
2. **[task.md](task.md)** — 작업 체크리스트. 현재 진행 상황을 확인하고, 완료된 작업은 체크(`[x]`)한다.
3. **[AGENTS.md](AGENTS.md)** — Next.js 에이전트 가이드. 현재 Next.js 버전의 breaking changes 및 참조 문서 경로를 안내한다.

> 모든 코드 작업은 prd.md의 명세를 따르고, task.md의 진행 상태를 반영해야 한다.

## Project Overview

AI 기반 모의 면접 웹 애플리케이션. 사용자가 브라우저에서 AI 면접관과 음성으로 면접을 진행한다.

## Tech Stack

- **Framework:** Next.js (App Router)
- **Styling:** Tailwind CSS
- **STT (Speech-to-Text):** OpenAI Whisper API
- **AI Interview:** OpenAI Assistants API (Thread 기반 대화 관리)
- **Data Storage:** 로컬 (localStorage / 파일 시스템)

## Common Commands

```bash
npm run dev          # 개발 서버 실행 (localhost:3000)
npm run build        # 프로덕션 빌드
npm run start        # 프로덕션 서버 실행
npm run lint         # ESLint 실행
```

## Architecture

### Page Flow (순서대로)

1. `/` — 사용자 등록 (이메일 + 전화번호 키패드 입력)
2. `/voice-test` — 음성 인식 테스트
3. `/interview-ready` — 면접 환경 체크리스트
4. `/interview` — 면접 진행 (AI 질문 → 사용자 음성 답변 반복)
5. `/interview/complete` — 면접 종료 및 Webhook 발송

### API Routes

| Endpoint | Purpose |
|----------|---------|
| `POST /api/register` | 사용자 정보 등록 |
| `POST /api/speech-to-text` | Whisper API로 음성→텍스트 변환 |
| `POST /api/interview/start` | Assistants API Thread 생성, 첫 질문 반환 |
| `POST /api/interview/answer` | 답변 전송, 다음 질문 반환 |
| `POST /api/interview/end` | 요약 생성 및 Webhook 발송 |

### Key Business Rules

- AI가 음성으로 질문을 출력하는 동안 녹음 버튼은 반드시 비활성화해야 한다.
- 면접 준비 화면의 체크리스트를 모두 체크해야 면접 시작 버튼이 활성화된다.
- 모든 질문-답변 완료 후에만 "다음" 버튼이 표시된다.
- 면접 종료 시 질문-답변 전문 + 요약본을 Webhook으로 POST 발송한다.

### Key State

- `isAISpeaking` — AI 발화 중 여부 (녹음 버튼 활성화 제어)
- `threadId` — Assistants API Thread ID (면접 세션 식별)
- `currentQuestionIndex` — 현재 질문 번호
- `interviewStatus` — `'idle' | 'in-progress' | 'completed'`

## Environment Variables

```
OPENAI_API_KEY=       # OpenAI API 키 (Whisper + Assistants API)
WEBHOOK_URL=          # 면접 결과 발송 Webhook URL
```
