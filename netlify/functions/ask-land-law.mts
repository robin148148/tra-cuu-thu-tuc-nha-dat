import type { Config, Context } from "@netlify/functions";
import { GoogleGenAI } from "@google/genai";
import proceduresData from "../../data/procedures.json";

interface ProcedureItem {
  title: string;
  category: string;
  summary: string;
  legalBasis?: string[];
  processingTime?: string;
  authority?: string;
  checklist?: Array<{ name: string; mandatory?: boolean; notes?: string }>;
}

const MODEL_ID = "gemini-3.8-flash";

function buildKnowledgeSummary(): string {
  const list = proceduresData as ProcedureItem[];
  return list
    .map((p, idx) => {
      const docs = (p.checklist || [])
        .map((c) => `- ${c.name}${c.notes ? ` (${c.notes})` : ""}`)
        .join("\n");
      return [
        `${idx + 1}. ${p.title} [${p.category}]`,
        `Tóm tắt: ${p.summary}`,
        p.legalBasis?.length ? `Căn cứ: ${p.legalBasis.join("; ")}` : "",
        p.processingTime ? `Thời hạn: ${p.processingTime}` : "",
        p.authority ? `Cơ quan giải quyết: ${p.authority}` : "",
        docs ? `Hồ sơ chính:\n${docs}` : "",
      ]
        .filter(Boolean)
        .join("\n");
    })
    .join("\n\n");
}

const KNOWLEDGE_CONTEXT = buildKnowledgeSummary();

const SYSTEM_INSTRUCTION = `Bạn là Trợ lý Tra cứu Thủ tục Nhà đất & Luật Đất đai Việt Nam (Luật Đất đai 2024, Nghị định 101/2024/NĐ-CP và các văn bản hướng dẫn liên quan) của cổng tracuunhadat247.

Nguyên tắc trả lời:
1. Trả lời bằng tiếng Việt rõ ràng, mạch lạc, dễ hiểu cho người dân (chia mục gạch đầu dòng ngắn gọn, nêu rõ giấy tờ cần chuẩn bị, cơ quan tiếp nhận, thời hạn và lưu ý thuế/phí nếu có).
2. Ưu tiên đối chiếu với kho dữ liệu thủ tục của cổng bên dưới khi câu hỏi liên quan trực tiếp.
3. Không bịa đặt số hiệu văn bản pháp luật nếu không chắc chắn; khi cần xác minh theo tình huống thực tế ở địa phương, nhắc người dùng kiểm tra tại Chi nhánh Văn phòng Đăng ký đất đai / Bộ phận Một cửa cấp huyện hoặc Phòng Công chứng.
4. Giữ câu trả lời súc tích (khoảng 150-350 từ), kết thúc bằng 1 dòng lưu ý ngắn rằng thông tin mang tính tham khảo nghiệp vụ hành chính.

Kho dữ liệu thủ tục hiện có trên cổng:
${KNOWLEDGE_CONTEXT}`;

export default async (req: Request, _context: Context) => {
  if (req.method !== "POST") {
    return Response.json(
      { error: "Chỉ hỗ trợ phương thức POST." },
      { status: 405 }
    );
  }

  const hasGateway =
    Boolean(Netlify.env.get("GOOGLE_GEMINI_BASE_URL")) ||
    Boolean(Netlify.env.get("GEMINI_API_KEY"));

  if (!hasGateway) {
    return Response.json(
      {
        error:
          "Netlify AI Gateway chưa kích hoạt cho môi trường này. Hãy đảm bảo dự án đã deploy production trên Netlify.",
      },
      { status: 503 }
    );
  }

  let body: { question?: string };
  try {
    body = (await req.json()) as { question?: string };
  } catch {
    return Response.json(
      { error: "Dữ liệu gửi lên không đúng định dạng JSON." },
      { status: 400 }
    );
  }

  const question = (body.question || "").trim();
  if (question.length < 4) {
    return Response.json(
      { error: "Vui lòng nhập câu hỏi tối thiểu 4 ký tự." },
      { status: 400 }
    );
  }
  if (question.length > 1000) {
    return Response.json(
      { error: "Câu hỏi quá dài (tối đa 1.000 ký tự)." },
      { status: 400 }
    );
  }

  try {
    // Netlify AI Gateway tự động tiêm GEMINI_API_KEY và GOOGLE_GEMINI_BASE_URL
    const ai = new GoogleGenAI({});
    const streamResult = await ai.models.generateContentStream({
      model: MODEL_ID,
      contents: question,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        maxOutputTokens: 4096,
        temperature: 0.3,
      },
    });

    const encoder = new TextEncoder();
    const readable = new ReadableStream({
      async start(controller) {
        try {
          for await (const chunk of streamResult) {
            const text = chunk.text;
            if (text) {
              controller.enqueue(encoder.encode(text));
            }
          }
          controller.close();
        } catch (err) {
          const msg =
            err instanceof Error ? err.message : "Lỗi luồng phản hồi AI";
          controller.enqueue(
            encoder.encode(`\n\n[Lỗi trong quá trình trả lời: ${msg}]`)
          );
          controller.close();
        }
      },
    });

    return new Response(readable, {
      status: 200,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-store",
        "X-AI-Model": MODEL_ID,
      },
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Không thể kết nối Netlify AI Gateway.";
    return Response.json(
      { error: `Lỗi AI Gateway: ${message}` },
      { status: 500 }
    );
  }
};

export const config: Config = {
  path: "/api/ask-land-law",
  method: ["POST"],
  rateLimit: {
    windowLimit: 10,
    windowSize: 60,
    aggregateBy: ["ip", "domain"],
    action: "rate_limit",
  },
};
