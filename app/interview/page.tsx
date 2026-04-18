"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";

interface QARecord {
  questionNumber: number;
  question: string;
  answer: string;
}

export default function InterviewPage() {
  const router = useRouter();
  const totalQuestions = 5;
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [isAISpeaking, setIsAISpeaking] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [questionText, setQuestionText] = useState("");
  const [answerText, setAnswerText] = useState("");
  const [error, setError] = useState("");
  const [threadId, setThreadId] = useState("");
  const [qaRecords, setQaRecords] = useState<QARecord[]>([]);
  const [isCompleted, setIsCompleted] = useState(false);
  const [audioLevels, setAudioLevels] = useState<number[]>(
    new Array(24).fill(0)
  );
  const startedAtRef = useRef(new Date().toISOString());
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const animFrameRef = useRef<number>(0);
  const streamRef = useRef<MediaStream | null>(null);

  const updateAudioLevels = useCallback(() => {
    if (!analyserRef.current) return;
    const analyser = analyserRef.current;
    const dataArray = new Uint8Array(analyser.frequencyBinCount);
    analyser.getByteFrequencyData(dataArray);

    const bars = 24;
    const sliceWidth = Math.floor(dataArray.length / bars);
    const levels: number[] = [];
    for (let i = 0; i < bars; i++) {
      let sum = 0;
      for (let j = 0; j < sliceWidth; j++) {
        sum += dataArray[i * sliceWidth + j];
      }
      levels.push(sum / sliceWidth / 255);
    }
    setAudioLevels(levels);
    animFrameRef.current = requestAnimationFrame(updateAudioLevels);
  }, []);

  // TTS: 브라우저 Web Speech API로 AI 질문 읽기
  function speakQuestion(text: string) {
    return new Promise<void>((resolve) => {
      if (!window.speechSynthesis) {
        resolve();
        return;
      }
      // 이전 음성 취소
      window.speechSynthesis.cancel();

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = "ko-KR";
      utterance.rate = 1;
      utterance.onend = () => resolve();
      utterance.onerror = () => resolve();

      setIsAISpeaking(true);
      window.speechSynthesis.speak(utterance);
    });
  }

  // 면접 시작: Thread 생성 + 첫 질문 받기
  useEffect(() => {
    async function startInterview() {
      try {
        const res = await fetch("/api/interview/start", { method: "POST" });
        const data = await res.json();

        if (!res.ok) {
          setError(data.error || "면접 시작에 실패했습니다.");
          setIsLoading(false);
          return;
        }

        setThreadId(data.threadId);
        setQuestionText(data.question);
        setCurrentQuestion(1);
        setIsLoading(false);

        // 첫 질문 TTS
        await speakQuestion(data.question);
        setIsAISpeaking(false);
      } catch {
        setError("네트워크 오류가 발생했습니다.");
        setIsLoading(false);
      }
    }

    startInterview();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 컴포넌트 정리
  useEffect(() => {
    return () => {
      cancelAnimationFrame(animFrameRef.current);
      streamRef.current?.getTracks().forEach((t) => t.stop());
      window.speechSynthesis?.cancel();
    };
  }, []);

  async function handleStartRecording() {
    setError("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const audioCtx = new AudioContext();
      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 128;
      source.connect(analyser);
      analyserRef.current = analyser;
      animFrameRef.current = requestAnimationFrame(updateAudioLevels);

      const mediaRecorder = new MediaRecorder(stream, {
        mimeType: "audio/webm",
      });
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      mediaRecorder.onstop = async () => {
        cancelAnimationFrame(animFrameRef.current);
        analyserRef.current = null;
        setAudioLevels(new Array(24).fill(0));
        audioCtx.close();

        stream.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
        const audioBlob = new Blob(chunksRef.current, { type: "audio/webm" });
        await processAnswer(audioBlob);
      };

      mediaRecorder.start();
      setIsRecording(true);
    } catch {
      setError("마이크를 사용할 수 없습니다. 권한을 확인해주세요.");
    }
  }

  function handleStopRecording() {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      setIsProcessing(true);
    }
  }

  async function processAnswer(audioBlob: Blob) {
    try {
      // 1. 음성 → 텍스트
      const sttFormData = new FormData();
      sttFormData.append("audio", audioBlob);

      const sttRes = await fetch("/api/speech-to-text", {
        method: "POST",
        body: sttFormData,
      });
      const sttData = await sttRes.json();

      if (!sttRes.ok) {
        setError(sttData.error || "음성 인식에 실패했습니다.");
        setIsProcessing(false);
        return;
      }

      const userAnswer = sttData.text;
      setAnswerText(userAnswer);

      // QA 기록 저장
      const newRecord: QARecord = {
        questionNumber: currentQuestion,
        question: questionText,
        answer: userAnswer,
      };
      setQaRecords((prev) => [...prev, newRecord]);

      // 마지막 질문이면 완료 처리
      if (currentQuestion >= totalQuestions) {
        setIsCompleted(true);
        setIsProcessing(false);
        return;
      }

      // 2. 답변 전송 → 다음 질문 받기
      const answerRes = await fetch("/api/interview/answer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ threadId, answer: userAnswer }),
      });
      const answerData = await answerRes.json();

      if (!answerRes.ok) {
        setError(answerData.error || "다음 질문을 가져오는데 실패했습니다.");
        setIsProcessing(false);
        return;
      }

      // 다음 질문 표시
      setIsProcessing(false);
      setAnswerText("");
      setQuestionText(answerData.question);
      setCurrentQuestion((prev) => prev + 1);

      // TTS로 질문 읽기
      await speakQuestion(answerData.question);
      setIsAISpeaking(false);
    } catch {
      setError("네트워크 오류가 발생했습니다. 다시 시도해주세요.");
      setIsProcessing(false);
    }
  }

  function handleGoToComplete() {
    // localStorage에 면접 데이터 저장 (종료 페이지에서 사용)
    localStorage.setItem(
      "interviewData",
      JSON.stringify({
        threadId,
        qaRecords: [
          ...qaRecords,
          ...(answerText && !qaRecords.find((r) => r.questionNumber === currentQuestion)
            ? [{ questionNumber: currentQuestion, question: questionText, answer: answerText }]
            : []),
        ],
        startedAt: startedAtRef.current,
      })
    );
    router.push("/interview/complete");
  }

  // 로딩 화면
  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-gray-50 px-4">
        <div className="w-full max-w-lg bg-white rounded-2xl shadow-lg p-8 text-center">
          <div className="animate-spin w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full mx-auto mb-4" />
          <h2 className="text-lg font-semibold text-gray-900 mb-2">
            면접을 준비하고 있습니다
          </h2>
          <p className="text-gray-500">
            AI 면접관이 질문을 준비 중입니다. 잠시만 기다려주세요.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gray-50 px-4">
      <div className="w-full max-w-lg bg-white rounded-2xl shadow-lg p-8">
        {/* 헤더 */}
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-xl font-bold text-gray-900">AI 모의 면접</h1>
          <span className="text-sm font-medium text-gray-500">
            {currentQuestion} / {totalQuestions}
          </span>
        </div>

        {/* 진행바 */}
        <div className="w-full h-2 bg-gray-200 rounded-full mb-8">
          <div
            className="h-full bg-blue-600 rounded-full transition-all duration-500"
            style={{
              width: `${(currentQuestion / totalQuestions) * 100}%`,
            }}
          />
        </div>

        {/* AI 질문 영역 */}
        <div className="mb-6 p-5 bg-blue-50 border border-blue-200 rounded-lg">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center">
              <svg
                className="w-4 h-4 text-white"
                fill="currentColor"
                viewBox="0 0 24 24"
              >
                <path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2z" />
              </svg>
            </div>
            <span className="text-sm font-medium text-blue-700">
              AI 면접관
            </span>
            {isAISpeaking && (
              <span className="flex items-center gap-1 text-xs text-blue-500">
                <span className="flex gap-0.5">
                  <span className="w-1 h-3 bg-blue-400 rounded-full animate-pulse" />
                  <span className="w-1 h-4 bg-blue-500 rounded-full animate-pulse [animation-delay:150ms]" />
                  <span className="w-1 h-2 bg-blue-400 rounded-full animate-pulse [animation-delay:300ms]" />
                </span>
                음성 출력 중...
              </span>
            )}
          </div>
          <p className="text-gray-900 leading-relaxed">{questionText}</p>
        </div>

        {/* 사용자 답변 영역 */}
        {answerText && (
          <div className="mb-6 p-5 bg-gray-50 border border-gray-200 rounded-lg">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-8 h-8 rounded-full bg-gray-600 flex items-center justify-center">
                <svg
                  className="w-4 h-4 text-white"
                  fill="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" />
                </svg>
              </div>
              <span className="text-sm font-medium text-gray-600">
                나의 답변
              </span>
            </div>
            <p className="text-gray-800 leading-relaxed">{answerText}</p>
          </div>
        )}

        {/* 녹음 버튼 */}
        {!isCompleted && (
          <div className="flex flex-col items-center mb-6">
            {!isRecording ? (
              <button
                type="button"
                onClick={handleStartRecording}
                disabled={isAISpeaking || isProcessing}
                className="w-20 h-20 rounded-full bg-red-500 hover:bg-red-600 active:bg-red-700 transition-colors flex items-center justify-center disabled:opacity-40 disabled:cursor-not-allowed"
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
                onClick={handleStopRecording}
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

            {/* 오디오 웨이브 */}
            {isRecording && (
              <div className="flex items-center justify-center gap-[3px] h-12 w-full max-w-xs mt-4">
                {audioLevels.map((level, i) => (
                  <div
                    key={i}
                    className="w-1.5 rounded-full bg-red-400 transition-all duration-75"
                    style={{ height: `${Math.max(4, level * 48)}px` }}
                  />
                ))}
              </div>
            )}

            <p className="text-sm text-gray-500 mt-3">
              {isAISpeaking
                ? "AI가 질문을 읽고 있습니다. 잠시 기다려주세요."
                : isRecording
                  ? "녹음 중... 완료되면 버튼을 눌러주세요."
                  : isProcessing
                    ? "답변을 처리하고 있습니다..."
                    : "마이크 버튼을 눌러 답변을 시작하세요."}
            </p>
          </div>
        )}

        {/* 에러 메시지 */}
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-sm text-red-700">{error}</p>
          </div>
        )}

        {/* 면접 완료 버튼 */}
        {isCompleted && (
          <button
            type="button"
            onClick={handleGoToComplete}
            className="w-full py-3 rounded-lg bg-green-600 text-white font-semibold hover:bg-green-700 transition-colors"
          >
            면접 결과 확인하기
          </button>
        )}
      </div>
    </div>
  );
}
