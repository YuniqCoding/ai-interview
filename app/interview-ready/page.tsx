"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const CHECKLIST_ITEMS = [
  { id: "quiet", label: "주변 환경이 조용한가요?" },
  { id: "mic", label: "마이크 상태가 괜찮은가요?" },
  { id: "headset", label: "이어폰/헤드셋을 착용하셨나요?" },
  { id: "focus", label: "면접에 집중할 준비가 되셨나요?" },
];

export default function InterviewReadyPage() {
  const router = useRouter();
  const [checked, setChecked] = useState<Record<string, boolean>>({});

  const allChecked = CHECKLIST_ITEMS.every((item) => checked[item.id]);

  function toggleItem(id: string) {
    setChecked((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gray-50 px-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-lg p-8">
        <h1 className="text-2xl font-bold text-center text-gray-900 mb-2">
          면접 준비
        </h1>
        <p className="text-center text-gray-500 mb-8">
          아래 항목을 모두 확인한 후 면접을 시작해주세요.
        </p>

        <div className="space-y-3 mb-8">
          {CHECKLIST_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => toggleItem(item.id)}
              className={`w-full flex items-center gap-3 p-4 rounded-lg border transition-colors text-left ${
                checked[item.id]
                  ? "border-blue-500 bg-blue-50"
                  : "border-gray-200 bg-white hover:bg-gray-50"
              }`}
            >
              <div
                className={`w-6 h-6 rounded-md border-2 flex items-center justify-center flex-shrink-0 transition-colors ${
                  checked[item.id]
                    ? "border-blue-500 bg-blue-500"
                    : "border-gray-300"
                }`}
              >
                {checked[item.id] && (
                  <svg
                    className="w-4 h-4 text-white"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={3}
                      d="M5 13l4 4L19 7"
                    />
                  </svg>
                )}
              </div>
              <span
                className={`text-base ${
                  checked[item.id]
                    ? "text-blue-900 font-medium"
                    : "text-gray-700"
                }`}
              >
                {item.label}
              </span>
            </button>
          ))}
        </div>

        <button
          type="button"
          disabled={!allChecked}
          onClick={() => router.push("/interview")}
          className="w-full py-3 rounded-lg bg-blue-600 text-white font-semibold text-lg hover:bg-blue-700 active:bg-blue-800 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
        >
          면접 시작
        </button>

        {!allChecked && (
          <p className="text-center text-sm text-gray-400 mt-3">
            모든 항목을 체크하면 면접을 시작할 수 있습니다.
          </p>
        )}
      </div>
    </div>
  );
}
