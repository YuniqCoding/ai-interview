"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";

type MicStatus = "pending" | "granted" | "denied";

export default function VoiceTestPage() {
  const router = useRouter();
  const [micStatus, setMicStatus] = useState<MicStatus>("pending");
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [recognizedText, setRecognizedText] = useState("");
  const [error, setError] = useState("");
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const TEST_SENTENCE = "안녕하세요, 저는 면접에 참여하고 있습니다.";

  const requestMicPermission = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((track) => track.stop());
      setMicStatus("granted");
    } catch {
      setMicStatus("denied");
    }
  }, []);

  useEffect(() => {
    requestMicPermission();
  }, [requestMicPermission]);

  async function startRecording() {
    setError("");
    setRecognizedText("");

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream, {
        mimeType: "audio/webm",
      });
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      mediaRecorder.onstop = async () => {
        stream.getTracks().forEach((track) => track.stop());
        const audioBlob = new Blob(chunksRef.current, { type: "audio/webm" });
        await sendToWhisper(audioBlob);
      };

      mediaRecorder.start();
      setIsRecording(true);
    } catch {
      setError("마이크를 사용할 수 없습니다. 권한을 확인해주세요.");
    }
  }

  function stopRecording() {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  }

  async function sendToWhisper(audioBlob: Blob) {
    setIsProcessing(true);
    try {
      const formData = new FormData();
      formData.append("audio", audioBlob);

      const res = await fetch("/api/speech-to-text", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "음성 인식에 실패했습니다.");
        return;
      }

      setRecognizedText(data.text);
    } catch {
      setError("네트워크 오류가 발생했습니다. 다시 시도해주세요.");
    } finally {
      setIsProcessing(false);
    }
  }

  function handleRetry() {
    setRecognizedText("");
    setError("");
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gray-50 px-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-lg p-8">
        <h1 className="text-2xl font-bold text-center text-gray-900 mb-2">
          음성 테스트
        </h1>
        <p className="text-center text-gray-500 mb-8">
          마이크가 정상적으로 동작하는지 확인합니다.
        </p>

        {/* 마이크 권한 거부 */}
        {micStatus === "denied" && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-red-700 text-sm font-medium mb-2">
              마이크 접근 권한이 거부되었습니다.
            </p>
            <p className="text-red-600 text-sm mb-3">
              브라우저 설정에서 마이크 권한을 허용한 후 다시 시도해주세요.
            </p>
            <button
              type="button"
              onClick={requestMicPermission}
              className="text-sm font-medium text-red-700 underline"
            >
              다시 요청하기
            </button>
          </div>
        )}

        {/* 마이크 권한 승인 */}
        {micStatus === "granted" && (
          <>
            {/* 테스트 문장 */}
            <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <p className="text-sm text-blue-600 mb-1">
                아래 문장을 읽어주세요:
              </p>
              <p className="text-lg font-medium text-blue-900">
                &ldquo;{TEST_SENTENCE}&rdquo;
              </p>
            </div>

            {/* 녹음 버튼 */}
            <div className="flex justify-center mb-6">
              {!isRecording ? (
                <button
                  type="button"
                  onClick={startRecording}
                  disabled={isProcessing}
                  className="w-20 h-20 rounded-full bg-red-500 hover:bg-red-600 active:bg-red-700 transition-colors flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <svg
                    className="w-8 h-8 text-white"
                    fill="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3z" />
                    <path d="M17 11c0 2.76-2.24 5-5 5s-5-2.24-5-5H5c0 3.53 2.61 6.43 6 6.92V21h2v-3.08c3.39-.49 6-3.39 6-6.92h-2z" />
                  </svg>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={stopRecording}
                  className="w-20 h-20 rounded-full bg-red-500 hover:bg-red-600 transition-colors flex items-center justify-center animate-pulse"
                >
                  <svg
                    className="w-8 h-8 text-white"
                    fill="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <rect x="6" y="6" width="12" height="12" rx="2" />
                  </svg>
                </button>
              )}
            </div>

            <p className="text-center text-sm text-gray-500 mb-6">
              {isRecording
                ? "녹음 중... 완료되면 버튼을 눌러주세요."
                : isProcessing
                  ? "음성을 분석하고 있습니다..."
                  : "마이크 버튼을 눌러 녹음을 시작하세요."}
            </p>

            {/* 인식 결과 */}
            {recognizedText && (
              <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg">
                <p className="text-sm text-green-600 mb-1">인식 결과:</p>
                <p className="text-lg font-medium text-green-900">
                  &ldquo;{recognizedText}&rdquo;
                </p>
              </div>
            )}

            {/* 에러 */}
            {error && (
              <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
                <p className="text-sm text-red-700">{error}</p>
              </div>
            )}

            {/* 재시도 / 다음 버튼 */}
            {(recognizedText || error) && (
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={handleRetry}
                  className="flex-1 py-3 rounded-lg border border-gray-300 text-gray-700 font-semibold hover:bg-gray-50 transition-colors"
                >
                  다시 시도
                </button>
                {recognizedText && (
                  <button
                    type="button"
                    onClick={() => router.push("/interview-ready")}
                    className="flex-1 py-3 rounded-lg bg-blue-600 text-white font-semibold hover:bg-blue-700 transition-colors"
                  >
                    다음 단계
                  </button>
                )}
              </div>
            )}
          </>
        )}

        {/* 권한 대기 중 */}
        {micStatus === "pending" && (
          <div className="text-center text-gray-500">
            <p>마이크 접근 권한을 요청하고 있습니다...</p>
          </div>
        )}
      </div>
    </div>
  );
}
