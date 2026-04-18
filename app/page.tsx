"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function RegisterPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [errors, setErrors] = useState<{ email?: string; phone?: string }>({});
  const [showPopup, setShowPopup] = useState(false);
  const [popupMessage, setPopupMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const keypadKeys = [
    ["1", "2", "3"],
    ["4", "5", "6"],
    ["7", "8", "9"],
    ["", "0", "⌫"],
  ];

  function formatPhone(digits: string) {
    if (digits.length <= 3) return digits;
    if (digits.length <= 7) return `${digits.slice(0, 3)}-${digits.slice(3)}`;
    return `${digits.slice(0, 3)}-${digits.slice(3, 7)}-${digits.slice(7, 11)}`;
  }

  function handleKeypadPress(key: string) {
    if (key === "⌫") {
      setPhone((prev) => prev.slice(0, -1));
    } else if (key !== "" && phone.length < 11) {
      setPhone((prev) => prev + key);
    }
  }

  function validateEmail(value: string) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
  }

  function validatePhone(value: string) {
    return /^01[0-9]{8,9}$/.test(value);
  }

  async function handleSubmit() {
    const newErrors: { email?: string; phone?: string } = {};

    if (!validateEmail(email)) {
      newErrors.email = "올바른 이메일 형식을 입력해주세요.";
    }
    if (!validatePhone(phone)) {
      newErrors.phone = "올바른 전화번호를 입력해주세요.";
    }

    setErrors(newErrors);

    if (Object.keys(newErrors).length === 0) {
      setIsSubmitting(true);
      try {
        const formattedPhone = formatPhone(phone);
        const res = await fetch("/api/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, phone: formattedPhone }),
        });

        const data = await res.json();

        if (!res.ok) {
          setErrors({ email: data.error || "등록에 실패했습니다." });
          return;
        }

        localStorage.setItem(
          "userInfo",
          JSON.stringify({ email, phone: formattedPhone })
        );
        setPopupMessage(data.message);
        setShowPopup(true);
      } catch {
        setErrors({ email: "네트워크 오류가 발생했습니다. 다시 시도해주세요." });
      } finally {
        setIsSubmitting(false);
      }
    }
  }

  function handlePopupConfirm() {
    router.push("/voice-test");
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gray-50 px-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-lg p-8">
        <h1 className="text-2xl font-bold text-center text-gray-900 mb-2">
          AI 모의 면접
        </h1>
        <p className="text-center text-gray-500 mb-8">
          면접을 시작하기 전에 정보를 입력해주세요.
        </p>

        {/* 이메일 입력 */}
        <div className="mb-6">
          <label
            htmlFor="email"
            className="block text-sm font-medium text-gray-700 mb-2"
          >
            이메일
          </label>
          <input
            id="email"
            type="email"
            placeholder="example@email.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={`w-full px-4 py-3 rounded-lg border text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 ${
              errors.email ? "border-red-400" : "border-gray-300"
            }`}
          />
          {errors.email && (
            <p className="mt-1 text-sm text-red-500">{errors.email}</p>
          )}
        </div>

        {/* 전화번호 키패드 */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            전화번호
          </label>

          {/* 디스플레이 영역 */}
          <div
            className={`w-full px-4 py-3 rounded-lg border text-center text-xl font-mono tracking-wider min-h-[52px] ${
              errors.phone ? "border-red-400" : "border-gray-300"
            } ${phone ? "text-gray-900" : "text-gray-400"}`}
          >
            {phone ? formatPhone(phone) : "010-0000-0000"}
          </div>
          {errors.phone && (
            <p className="mt-1 text-sm text-red-500">{errors.phone}</p>
          )}

          {/* 키패드 */}
          <div className="mt-4 grid grid-cols-3 gap-2">
            {keypadKeys.flat().map((key, idx) => (
              <button
                key={idx}
                type="button"
                disabled={key === ""}
                onClick={() => handleKeypadPress(key)}
                className={`h-14 rounded-lg text-xl font-medium transition-colors ${
                  key === ""
                    ? "invisible"
                    : key === "⌫"
                      ? "bg-gray-200 text-gray-600 hover:bg-gray-300 active:bg-gray-400"
                      : "bg-gray-100 text-gray-900 hover:bg-gray-200 active:bg-gray-300"
                }`}
              >
                {key}
              </button>
            ))}
          </div>
        </div>

        {/* 등록 버튼 */}
        <button
          type="button"
          onClick={handleSubmit}
          disabled={isSubmitting}
          className="w-full py-3 rounded-lg bg-blue-600 text-white font-semibold text-lg hover:bg-blue-700 active:bg-blue-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isSubmitting ? "등록 중..." : "등록하기"}
        </button>
      </div>

      {/* 등록 완료 팝업 */}
      {showPopup && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl shadow-xl p-8 max-w-sm w-full mx-4 text-center">
            <div className="text-4xl mb-4">✅</div>
            <h2 className="text-xl font-bold text-gray-900 mb-2">
              {popupMessage}
            </h2>
            <p className="text-gray-500 mb-6">
              확인 버튼을 누르면 음성 테스트로 이동합니다.
            </p>
            <button
              type="button"
              onClick={handlePopupConfirm}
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
