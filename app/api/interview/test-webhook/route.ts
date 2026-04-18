import { NextResponse } from "next/server";

export async function POST() {
  try {
    const interviewWebhookUrl = process.env.INTERVIEW_WEBHOOK_URL;

    if (!interviewWebhookUrl) {
      return NextResponse.json(
        { error: "INTERVIEW_WEBHOOK_URL이 설정되지 않았습니다." },
        { status: 500 }
      );
    }

    const dummyQuestions = [
      {
        questionNumber: 1,
        question: "자기소개를 해주세요.",
        answer:
          "안녕하세요, 저는 3년차 프론트엔드 개발자입니다. React와 Next.js를 주로 사용하고 있으며, 사용자 경험 개선에 관심이 많습니다.",
      },
      {
        questionNumber: 2,
        question: "지원 동기는 무엇인가요?",
        answer:
          "귀사의 AI 기반 서비스에 큰 관심이 있습니다. 특히 사용자 중심의 제품 개발 철학에 공감하여 지원하게 되었습니다.",
      },
      {
        questionNumber: 3,
        question: "가장 어려웠던 프로젝트 경험을 말씀해주세요.",
        answer:
          "실시간 협업 에디터를 개발했을 때가 가장 도전적이었습니다. WebSocket과 CRDT를 활용하여 동시 편집 충돌 문제를 해결한 경험이 있습니다.",
      },
      {
        questionNumber: 4,
        question: "팀에서 갈등이 생겼을 때 어떻게 해결하시나요?",
        answer:
          "먼저 상대방의 의견을 충분히 경청하고, 데이터나 근거를 기반으로 논의합니다. 필요하면 프로토타입을 만들어서 비교하는 방식을 선호합니다.",
      },
      {
        questionNumber: 5,
        question: "5년 후 자신의 모습을 어떻게 그리고 계신가요?",
        answer:
          "기술적으로는 풀스택 역량을 갖추고, 팀 리드로서 주니어 개발자들의 성장을 도울 수 있는 시니어 엔지니어가 되고 싶습니다.",
      },
    ];

    const interviewlog = dummyQuestions
      .map(
        (q) => `질문${q.questionNumber}: ${q.question}, 답변${q.questionNumber}: ${q.answer}`
      )
      .join("\n");

    const webhookRes = await fetch(interviewWebhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        phone: "010-5555-5555",
        interviewlog,
      }),
    });

    if (!webhookRes.ok) {
      return NextResponse.json(
        { error: "Webhook 전송에 실패했습니다.", status: webhookRes.status },
        { status: 502 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "더미 데이터 전송 완료",
      sentData: interviewlog,
    });
  } catch {
    return NextResponse.json(
      { error: "서버 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}
