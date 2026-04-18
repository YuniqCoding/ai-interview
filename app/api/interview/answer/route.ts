import { NextRequest, NextResponse } from "next/server";

const OPENAI_API = "https://api.openai.com/v1";

export async function POST(req: NextRequest) {
  try {
    const { threadId, answer } = await req.json();

    if (!threadId || !answer) {
      return NextResponse.json(
        { error: "threadId와 answer가 필요합니다." },
        { status: 400 }
      );
    }

    const apiKey = process.env.OPENAI_API_KEY;
    const assistantId = process.env.OPENAI_ASSISTANT_ID;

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

    // 1. 사용자 답변 메시지 추가
    await fetch(`${OPENAI_API}/threads/${threadId}/messages`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        role: "user",
        content: answer,
      }),
    });

    // 2. Run 생성
    const runRes = await fetch(`${OPENAI_API}/threads/${threadId}/runs`, {
      method: "POST",
      headers,
      body: JSON.stringify({ assistant_id: assistantId }),
    });

    if (!runRes.ok) {
      return NextResponse.json(
        { error: "Assistant 실행에 실패했습니다." },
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
        return NextResponse.json(
          { error: "AI 응답 생성에 실패했습니다." },
          { status: 502 }
        );
      }
      attempts++;
    }

    // 3. 응답 가져오기
    const messagesRes = await fetch(
      `${OPENAI_API}/threads/${threadId}/messages?order=desc&limit=1`,
      { headers }
    );
    const messagesData = await messagesRes.json();
    const assistantMessage = messagesData.data[0];

    const questionText =
      assistantMessage?.content?.[0]?.type === "text"
        ? assistantMessage.content[0].text.value
        : "";

    return NextResponse.json({
      question: questionText,
    });
  } catch {
    return NextResponse.json(
      { error: "서버 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}
