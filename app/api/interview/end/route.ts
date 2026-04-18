import { NextRequest, NextResponse } from "next/server";

const OPENAI_API = "https://api.openai.com/v1";

export async function POST(req: NextRequest) {
  try {
    const { threadId, userInfo, questions, startedAt } = await req.json();

    if (!threadId) {
      return NextResponse.json(
        { error: "threadId가 필요합니다." },
        { status: 400 }
      );
    }

    const apiKey = process.env.OPENAI_API_KEY;
    const assistantId = process.env.OPENAI_ASSISTANT_ID;
    const webhookUrl = process.env.WEBHOOK_URL;
    const interviewWebhookUrl = process.env.INTERVIEW_WEBHOOK_URL;

    if (!apiKey || !assistantId) {
      return NextResponse.json(
        { error: "API 키 또는 Assistant ID가 설정되지 않았습니다." },
        { status: 500 }
      );
    }

    const headers = {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      "OpenAI-Beta": "assistants=v2",
    };

    // 1. 요약 요청
    await fetch(`${OPENAI_API}/threads/${threadId}/messages`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        role: "user",
        content:
          "면접이 종료되었습니다. 지금까지의 면접 내용을 간결하게 요약해주세요. 지원자의 강점, 약점, 전체적인 인상을 포함해주세요.",
      }),
    });

    const runRes = await fetch(`${OPENAI_API}/threads/${threadId}/runs`, {
      method: "POST",
      headers,
      body: JSON.stringify({ assistant_id: assistantId }),
    });

    if (!runRes.ok) {
      return NextResponse.json(
        { error: "요약 생성에 실패했습니다." },
        { status: 502 }
      );
    }

    const run = await runRes.json();

    // Run 완료 대기
    let runStatus = run.status;
    let attempts = 0;
    while (runStatus !== "completed" && attempts < 30) {
      await new Promise((r) => setTimeout(r, 1000));
      const statusRes = await fetch(
        `${OPENAI_API}/threads/${threadId}/runs/${run.id}`,
        { headers }
      );
      const statusData = await statusRes.json();
      runStatus = statusData.status;

      if (statusData.status === "failed" || statusData.status === "cancelled") {
        break;
      }
      attempts++;
    }

    // 요약 가져오기
    const messagesRes = await fetch(
      `${OPENAI_API}/threads/${threadId}/messages?order=desc&limit=1`,
      { headers }
    );
    const messagesData = await messagesRes.json();
    const summaryMessage = messagesData.data[0];
    const summary =
      summaryMessage?.content?.[0]?.type === "text"
        ? summaryMessage.content[0].text.value
        : "요약을 생성할 수 없습니다.";

    // 2. 면접 전체 대화 로그를 텍스트로 구성
    const qaList = questions || [];
    const interviewlog = qaList
      .map(
        (q: { questionNumber: number; question: string; answer: string }) =>
          `질문${q.questionNumber}: ${q.question}, 답변${q.questionNumber}: ${q.answer}`
      )
      .join("\n");

    // 3. 면접 로그 Webhook 발송 (interviewlog 키)
    let webhookSent = false;
    if (interviewWebhookUrl) {
      try {
        const logRes = await fetch(interviewWebhookUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            phone: userInfo?.phone || "",
            interviewlog,
          }),
        });
        webhookSent = logRes.ok;
      } catch {
        webhookSent = false;
      }
    }

    // 4. 기존 Webhook 발송 (사용자 정보 + 요약)
    if (webhookUrl) {
      try {
        await fetch(webhookUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            user: userInfo || {},
            interview: {
              startedAt: startedAt || new Date().toISOString(),
              endedAt: new Date().toISOString(),
              questions: qaList,
            },
            summary,
          }),
        });
      } catch {
        // 기존 웹훅 실패는 무시
      }
    }

    return NextResponse.json({
      summary,
      webhookSent,
    });
  } catch {
    return NextResponse.json(
      { error: "서버 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}
