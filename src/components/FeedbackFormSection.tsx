"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  Loader2,
  MailCheck,
  MessageSquarePlus,
  Send,
} from "lucide-react";

const TOPICS = [
  "Hỏi thêm về thủ tục Sổ đỏ / Sang tên",
  "Đề xuất bổ sung quy định / biểu mẫu mới",
  "Góp ý tính năng Tính thuế & Phí",
  "Báo lỗi thông tin trên trang web",
];

export default function FeedbackFormSection() {
  const [status, setStatus] = useState<"idle" | "submitting" | "ok" | "error">(
    "idle"
  );
  const [errorMessage, setErrorMessage] = useState("");

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("submitting");
    setErrorMessage("");

    const form = event.currentTarget;
    const formData = new FormData(form);
    const body = new URLSearchParams();
    formData.forEach((value, key) => {
      body.append(key, String(value));
    });

    try {
      const res = await fetch("/__forms.html", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: body.toString(),
      });

      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }

      form.reset();
      setStatus("ok");
    } catch {
      setStatus("error");
      setErrorMessage(
        "Không thể gửi biểu mẫu lúc này. Vui lòng thử lại sau ít phút."
      );
    }
  }

  return (
    <section
      id="gop-y-lien-he"
      className="scroll-mt-24 rounded-3xl border-2 border-slate-200 bg-white p-6 shadow-sm sm:p-8"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3.5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-700 text-white shadow-sm">
            <MessageSquarePlus className="h-6 w-6" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-2xl font-extrabold tracking-tight text-slate-900">
                Gửi Góp ý &amp; Yêu cầu Bổ sung Thủ tục
              </h2>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-900">
                <MailCheck className="h-3.5 w-3.5" />
                Netlify Forms
              </span>
            </div>
            <p className="mt-1 text-base text-slate-600">
              Cần cập nhật biểu mẫu mới hoặc phản hồi nội dung? Gửi trực tiếp
              tại đây — dữ liệu được lưu an toàn và chống spam tự động qua
              Netlify Forms.
            </p>
          </div>
        </div>
      </div>

      {status === "ok" ? (
        <div className="mt-6 flex flex-col items-start gap-4 rounded-2xl border-2 border-emerald-200 bg-emerald-50 p-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-7 w-7 shrink-0 text-emerald-600" />
            <div>
              <h3 className="text-lg font-extrabold text-emerald-950">
                Đã gửi góp ý thành công!
              </h3>
              <p className="mt-1 text-base text-emerald-800">
                Cảm ơn bạn đã đóng góp cho cổng tra cứu. Ban quản trị sẽ xem xét
                và cập nhật thông tin sớm nhất.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setStatus("idle")}
            className="shrink-0 rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-800"
          >
            Gửi thêm góp ý khác
          </button>
        </div>
      ) : (
        <form
          name="gop-y-nha-dat"
          method="POST"
          onSubmit={handleSubmit}
          className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2"
        >
          <input type="hidden" name="form-name" value="gop-y-nha-dat" />
          <p className="hidden" aria-hidden="true">
            <label>
              Không điền ô này: <input name="bot-field" />
            </label>
          </p>

          <div>
            <label
              htmlFor="fb-ho-ten"
              className="mb-1.5 block text-sm font-bold text-slate-800"
            >
              Họ và tên <span className="text-red-600">*</span>
            </label>
            <input
              id="fb-ho-ten"
              name="ho-ten"
              type="text"
              required
              placeholder="Ví dụ: Nguyễn Văn An"
              className="w-full rounded-xl border-2 border-slate-300 bg-white px-4 py-3 text-base font-medium text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-100"
            />
          </div>

          <div>
            <label
              htmlFor="fb-email"
              className="mb-1.5 block text-sm font-bold text-slate-800"
            >
              Email nhận phản hồi
            </label>
            <input
              id="fb-email"
              name="email"
              type="email"
              placeholder="Ví dụ: tenban@gmail.com"
              className="w-full rounded-xl border-2 border-slate-300 bg-white px-4 py-3 text-base font-medium text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-100"
            />
          </div>

          <div>
            <label
              htmlFor="fb-dien-thoai"
              className="mb-1.5 block text-sm font-bold text-slate-800"
            >
              Số điện thoại (không bắt buộc)
            </label>
            <input
              id="fb-dien-thoai"
              name="dien-thoai"
              type="tel"
              placeholder="Ví dụ: 09xx xxx xxx"
              className="w-full rounded-xl border-2 border-slate-300 bg-white px-4 py-3 text-base font-medium text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-100"
            />
          </div>

          <div>
            <label
              htmlFor="fb-chuyen-muc"
              className="mb-1.5 block text-sm font-bold text-slate-800"
            >
              Chuyên mục góp ý <span className="text-red-600">*</span>
            </label>
            <select
              id="fb-chuyen-muc"
              name="chuyen-muc"
              required
              defaultValue={TOPICS[0]}
              className="w-full rounded-xl border-2 border-slate-300 bg-white px-4 py-3 text-base font-medium text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-100"
            >
              {TOPICS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="fb-noi-dung"
              className="mb-1.5 block text-sm font-bold text-slate-800"
            >
              Nội dung chi tiết <span className="text-red-600">*</span>
            </label>
            <textarea
              id="fb-noi-dung"
              name="noi-dung"
              rows={4}
              required
              placeholder="Nhập câu hỏi, thủ tục muốn bổ sung hoặc nội dung góp ý của bạn..."
              className="w-full rounded-xl border-2 border-slate-300 bg-white px-4 py-3 text-base font-medium text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-100"
            />
          </div>

          {status === "error" && (
            <div className="rounded-xl border-2 border-red-200 bg-red-50 px-4 py-3 text-sm font-bold text-red-800 sm:col-span-2">
              {errorMessage}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 sm:col-span-2">
            <p className="text-xs font-medium text-slate-500">
              Hệ thống lọc spam tự động bằng Honeypot &amp; Akismet của Netlify.
            </p>
            <button
              type="submit"
              disabled={status === "submitting"}
              className="inline-flex items-center gap-2 rounded-2xl bg-emerald-700 px-6 py-3.5 text-base font-bold text-white shadow-sm transition hover:bg-emerald-800 disabled:opacity-50"
            >
              {status === "submitting" ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  Đang gửi...
                </>
              ) : (
                <>
                  <Send className="h-5 w-5" />
                  Gửi Góp ý
                </>
              )}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
