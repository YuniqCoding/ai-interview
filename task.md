# Task Checklist

> 각 STEP 완료 시 체크박스에 `x`를 표시합니다.

---

## STEP 1. 프로젝트 초기 설정

- [x] Next.js 프로젝트 생성 (App Router, TypeScript)
- [x] Tailwind CSS 설정
- [x] 환경 변수 파일 생성 (`.env.local` — `OPENAI_API_KEY`, `WEBHOOK_URL`)
- [ ] 프로젝트 폴더 구조 생성 (`app/`, `components/`, `lib/`, `hooks/`)
- [x] 공통 레이아웃 및 글로벌 스타일 설정

---

## STEP 2. 사용자 등록 페이지 (`/`)

- [x] 이메일 입력 필드 구현
- [x] 전화번호 키패드 UI 구현 (숫자 0~9, 백스페이스 버튼)
- [x] 키패드 상단 디스플레이 영역 (입력된 번호 실시간 표시)
- [x] 입력값 유효성 검사 (이메일 형식, 전화번호 형식)
- [x] 등록 완료 팝업 구현
- [x] 사용자 정보 localStorage 저장
- [x] 확인 버튼 클릭 시 `/voice-test`로 이동

---

## STEP 3. 음성 테스트 페이지 (`/voice-test`)

- [x] 브라우저 마이크 접근 권한 요청
- [x] 마이크 권한 거부 시 안내 메시지 표시
- [x] 테스트 문장 표시
- [x] 녹음 기능 구현 (MediaRecorder API)
- [x] 녹음된 음성을 Whisper API로 전송하여 텍스트 변환
- [x] 변환된 텍스트 화면에 표시
- [x] 재시도 버튼 구현
- [x] 다음 단계(`/interview-ready`)로 이동 버튼

---

## STEP 4. API 라우트 — 음성 인식 (`/api/speech-to-text`)

- [x] 음성 파일(Blob) 수신 처리
- [x] OpenAI Whisper API 호출
- [x] 변환된 텍스트 응답 반환
- [x] 에러 핸들링 (API 실패, 잘못된 형식 등)

---

## STEP 5. 면접 준비 페이지 (`/interview-ready`)

- [x] 체크리스트 UI 구현
  - [x] "주변 환경이 조용한가요?"
  - [x] "마이크 상태가 괜찮은가요?"
  - [x] "이어폰/헤드셋을 착용하셨나요?"
  - [x] "면접에 집중할 준비가 되셨나요?"
- [x] 모든 항목 체크 시 면접 시작 버튼 활성화
- [x] 미체크 항목 있을 시 버튼 비활성화(disabled)
- [x] 면접 시작 버튼 클릭 시 `/interview`로 이동

---

## STEP 6. API 라우트 — 면접 관리

### 6-1. 면접 시작 (`/api/interview/start`)

- [x] OpenAI Assistants API로 새 Thread 생성
- [x] Assistant에게 첫 질문 요청
- [x] Thread ID + 첫 질문 텍스트 응답 반환

### 6-2. 답변 처리 (`/api/interview/answer`)

- [x] Thread ID + 사용자 답변 텍스트 수신
- [x] Assistants API Thread에 답변 메시지 추가
- [x] 다음 질문 또는 면접 종료 여부 응답 반환

### 6-3. 면접 종료 (`/api/interview/end`)

- [x] 면접 전체 내용 요약 생성 (Assistants API)
- [x] Webhook URL로 면접 데이터 POST 발송 (사용자 정보, 질문-답변, 요약)
- [x] 발송 결과 응답 반환

---

## STEP 7. 면접 진행 페이지 (`/interview`)

- [x] 면접 시작 API 호출 및 Thread 생성
- [x] AI 질문 텍스트 표시 영역
- [x] AI 질문 TTS 음성 출력 (Web Speech API 또는 OpenAI TTS)
- [x] AI 발화 중 녹음 버튼 비활성화 처리
- [x] AI 발화 완료 후 녹음 버튼 활성화
- [x] 사용자 음성 녹음 → Whisper API 텍스트 변환
- [x] 변환된 답변을 면접 답변 API로 전송
- [x] 다음 질문 수신 → 질문-답변 반복 루프
- [x] 진행 상태 표시 (현재 질문 번호 / 전체)
- [x] 모든 질문 완료 시 "다음" 버튼 표시
- [x] "다음" 버튼 클릭 시 `/interview/complete`로 이동

---

## STEP 8. 면접 종료 페이지 (`/interview/complete`)

- [x] 면접 종료 API 호출 (요약 생성 + Webhook 발송)
- [x] 종료 안내 팝업 표시 ("면접이 종료되었습니다. 참여해 주셔서 감사합니다.")
- [x] 확인 버튼 클릭 시 초기 화면(`/`)으로 이동

---

## STEP 9. 마무리 및 검증

- [ ] 전체 플로우 통합 테스트 (등록 → 음성 테스트 → 준비 → 면접 → 종료)
- [ ] 에러 상태 처리 확인 (네트워크 오류, API 실패 등)
- [ ] 반응형 UI 확인 (모바일/데스크탑)
- [ ] 빌드 정상 확인 (`npm run build`)
