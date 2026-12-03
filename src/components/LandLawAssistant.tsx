"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  Bot,
  Loader2,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
} from "lucide-react";

const SAMPLE_QUESTIONS = [
  "Thủ tục sang tên sổ đỏ khi mua bán gồm những giấy tờ gì?",
  "Tặng cho nhà đất giữa cha mẹ và con có được miễn thuế TNCN không?",
  "Hồ sơ khai nhận di sản thừa kế đất đai cần chuẩn bị gì?",
  "Thời gian giải quyết cấp đổi sổ đỏ theo Luật Đất đai 2024 là bao lâu?",
];

export default function LandLawAssistant() {
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastAsked, setLastAsked] = useState("");

  async function askAI(customQuestion?: string) {
    const q = (customQuestion ?? question).trim();
    if (q.length < 4 || loading) return;

    setQuestion(q);
    setLastAsked(q);
    setAnswer("");
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/ask-land-law", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: q }),
      });

      if (res.status === 429) {
        setError(
          "Bạn đã gửi quá 10 câu hỏi trong 1 phút (Giới hạn bảo vệ Netlify Rate Limiting). Vui lòng đợi khoảng 1 phút rồi thử lại."
        );
        return;
      }

      if (!res.ok) {
        const data = await res.json().catch(() => null);
        setError(
          data?.error ||
            `Máy chủ trả về lỗi (${res.status}). Vui lòng thử lại sau.`
        );
        return;
      }

      if (!res.body) {
        setAnswer(await res.text());
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder("utf-8");
      let fullText = "";

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        fullText += decoder.decode(value, { stream: true });
        setAnswer(fullText);
      }
      fullText += decoder.decode();
      setAnswer(fullText);
    } catch {
      setError(
        "Không thể kết nối tới Trợ lý AI. Nếu bạn đang mở file tĩnh trực tiếp, hãy truy cập qua bản web triển khai trên Netlify."
      );
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    askAI();
  }

  return (
    <section
      id="tro-ly-ai-nha-dat"
      className="scroll-mt-24 rounded-3xl border-2 border-slate-200 bg-white p-6 shadow-sm sm:p-8"
    >
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3.5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-slate-900 text-amber-400 shadow-sm">
            <Bot className="h-6 w-6" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-2xl font-extrabold tracking-tight text-slate-900">
                Trợ lý AI Hỏi đáp Luật Đất đai 2024
              </h2>
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900">
                <Sparkles className="h-3.5 w-3.5" />
                Netlify AI Gateway
              </span>
            </div>
            <p className="mt-1 text-base text-slate-600">
              Đặt câu hỏi bằng tiếng Việt thông thường về thủ tục sổ đỏ, mua bán,
              tặng cho, thừa kế, thuế phí — AI tra cứu trực tiếp trên kho dữ liệu
              cổng và trả lời ngay.
            </p>
          </div>
        </div>

        <div className="inline-flex items-center gap-1.5 self-start rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-800 sm:self-center">
          <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
          Bảo vệ Rate Limit (10 câu/phút)
        </div>
      </div>

      {/* Quick sample questions */}
      <div className="mt-5">
        <p className="text-sm font-bold text-slate-700">
          Câu hỏi gợi ý (bấm để hỏi ngay):
        </p>
        <div className="mt-2.5 flex flex-wrap gap-2.5">
          {SAMPLE_QUESTIONS.map((q) => (
            <button
              key={q}
              type="button"
              disabled={loading}
              onClick={() => askAI(q)}
              className="rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-left text-sm font-semibold text-slate-800 transition hover:border-amber-500 hover:bg-amber-50 hover:text-slate-950 disabled:opacity-50"
            >
              {q}
            </button>
          ))}
        </div>
      </div>

      {/* Input form */}
      <form onSubmit={handleSubmit} className="mt-5">
        <label
          htmlFor="ai-land-law-input"
          className="mb-2 block text-sm font-bold text-slate-800"
        >
          Nhập câu hỏi của bạn:
        </label>
        <div className="flex flex-col gap-3 sm:flex-row">
          <input
            id="ai-land-law-input"
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            maxLength={1000}
            placeholder="Ví dụ: Sang tên sổ đỏ cho con ruột cần giấy tờ gì và có mất thuế không?"
            className="w-full rounded-2xl border-2 border-slate-300 bg-white px-4 py-3.5 text-base font-medium text-slate-900 placeholder:text-slate-400 focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-200"
          />
          <button
            type="submit"
            disabled={loading || question.trim().length < 4}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl bg-slate-900 px-6 py-3.5 text-base font-bold text-amber-400 shadow-sm transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" />
                Đang trả lời...
              </>
            ) : (
              <>
                <Send className="h-5 w-5" />
                Hỏi Trợ lý AI
              </>
            )}
          </button>
        </div>
      </form>

      {/* Error Box */}
      {error && (
        <div
          role="alert"
          className="mt-5 flex items-start gap-3 rounded-2xl border-2 border-red-200 bg-red-50 p-4 text-sm font-medium text-red-900"
        >
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
          <div>{error}</div>
        </div>
      )}

      {/* Answer Box */}
      {(answer || loading) && (
        <div className="mt-5 rounded-2xl border-2 border-amber-200 bg-amber-50/40 p-5">
          <div className="mb-3 flex items-center justify-between gap-2 border-b border-amber-200/80 pb-2.5">
            <div className="text-sm font-bold text-slate-900">
              Câu hỏi: <span className="font-semibold text-slate-700">{lastAsked}</span>
            </div>
            {!loading && answer && (
              <button
                type="button"
                onClick={() => {
                  setAnswer("");
                  setQuestion("");
                  setLastAsked("");
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-bold text-slate-700 hover:bg-slate-100"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Xóa
              </button>
            )}
          </div>
          <div className="whitespace-pre-wrap text-base leading-relaxed text-slate-900">
            {answer || "Đang kết nối Netlify AI Gateway và tổng hợp căn cứ pháp lý..."}
          </div>
        </div>
      )}
    </section>
  );
}
