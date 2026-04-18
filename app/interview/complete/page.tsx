"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

export default function InterviewCompletePage() {
  const router = useRouter();
  const [showPopup, setShowPopup] = useState(false);
  const [isProcessing, setIsProcessing] = useState(true);
  const [error, setError] = useState("");
  const [webhookSent, setWebhookSent] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState("");

  useEffect(() => {
    async function endInterview() {
      try {
        const interviewDataStr = localStorage.getItem("interviewData");
        const userInfoStr = localStorage.getItem("userInfo");

        if (!interviewDataStr) {
          setError("면접 데이터를 찾을 수 없습니다.");
          setIsProcessing(false);
          return;
        }

        const interviewData = JSON.parse(interviewDataStr);
        const userInfo = userInfoStr ? JSON.parse(userInfoStr) : {};

        const res = await fetch("/api/interview/end", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            threadId: interviewData.threadId,
            userInfo,
            questions: interviewData.qaRecords,
            startedAt: interviewData.startedAt,
          }),
        });

        const data = await res.json();

        if (!res.ok) {
          setError(data.error || "면접 종료 처리에 실패했습니다.");
          setIsProcessing(false);
          return;
        }

        setWebhookSent(data.webhookSent);
        setIsProcessing(false);
        setShowPopup(true);

        // 면접 데이터 정리
        localStorage.removeItem("interviewData");
      } catch {
        setError("네트워크 오류가 발생했습니다.");
        setIsProcessing(false);
      }
    }

    endInterview();
  }, []);

  // 처리 중 화면
  if (isProcessing) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-gray-50 px-4">
        <div className="w-full max-w-md bg-white rounded-2xl shadow-lg p-8 text-center">
          <div className="animate-spin w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full mx-auto mb-4" />
          <h2 className="text-lg font-semibold text-gray-900 mb-2">
            면접 결과를 처리하고 있습니다
          </h2>
          <p className="text-gray-500">
            요약을 생성하고 결과를 전송 중입니다. 잠시만 기다려주세요.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gray-50 px-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-lg p-8 text-center">
        <div className="text-6xl mb-4">🎉</div>
        <h1 className="text-2xl font-bold text-gray-900 mb-2">
          면접이 종료되었습니다
        </h1>
        <p className="text-gray-500 mb-6">참여해 주셔서 감사합니다.</p>

        {/* 처리 상태 */}
        <div className="mb-6 p-4 bg-gray-50 border border-gray-200 rounded-lg">
          <div className="flex items-center justify-center gap-2 text-sm text-gray-600">
            {webhookSent ? (
              <>
                <svg
                  className="w-5 h-5 text-green-500"
                  fill="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" />
                </svg>
                면접 데이터 전송 완료
              </>
            ) : (
              <>
                <svg
                  className="w-5 h-5 text-yellow-500"
                  fill="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path d="M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z" />
                </svg>
                데이터 전송에 실패했습니다
              </>
            )}
          </div>
        </div>

        {/* 에러 */}
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-sm text-red-700">{error}</p>
          </div>
        )}

        <button
          type="button"
          onClick={() => router.push("/")}
          className="w-full py-3 rounded-lg bg-blue-600 text-white font-semibold hover:bg-blue-700 transition-colors"
        >
          처음으로 돌아가기
        </button>

        {/* 웹훅 테스트 버튼 */}
        <button
          type="button"
          disabled={isTesting}
          onClick={async () => {
            setIsTesting(true);
            setTestResult("");
            try {
              const res = await fetch("/api/interview/test-webhook", {
                method: "POST",
              });
              const data = await res.json();
              setTestResult(
                res.ok
                  ? "더미 데이터 전송 성공! Make에서 확인해보세요."
                  : data.error || "전송 실패"
              );
            } catch {
              setTestResult("네트워크 오류");
            } finally {
              setIsTesting(false);
            }
          }}
          className="w-full mt-3 py-3 rounded-lg border-2 border-dashed border-orange-300 text-orange-600 font-semibold hover:bg-orange-50 transition-colors disabled:opacity-50"
        >
          {isTesting ? "전송 중..." : "더미 데이터로 웹훅 테스트"}
        </button>

        {testResult && (
          <div
            className={`mt-3 p-3 rounded-lg text-sm ${
              testResult.includes("성공")
                ? "bg-green-50 text-green-700 border border-green-200"
                : "bg-red-50 text-red-700 border border-red-200"
            }`}
          >
            {testResult}
          </div>
        )}
      </div>

      {/* 종료 팝업 */}
      {showPopup && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl shadow-xl p-8 max-w-sm w-full mx-4 text-center">
            <div className="text-4xl mb-4">✅</div>
            <h2 className="text-xl font-bold text-gray-900 mb-2">
              면접이 종료되었습니다.
            </h2>
            <p className="text-gray-500 mb-6">
              참여해 주셔서 감사합니다.
            </p>
            <button
              type="button"
              onClick={() => setShowPopup(false)}
              className="w-full py-3 rounded-lg bg-blue-600 text-white font-semibold hover:bg-blue-700 transition-colors"
            >
              확인
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
