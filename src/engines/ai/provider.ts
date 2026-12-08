import type { LanguageCode } from "@/types/domain";

export interface AIProviderStatus {
  isConfigured: boolean;
  providerName: string;
  messageVi: string;
}

export interface AIChatRequest {
  languageCode: LanguageCode;
  mode: string;
  message: string;
}

export interface AIChatResponse {
  configured: boolean;
  reply: string;
  notice?: string;
}

export function getAIProviderStatus(): AIProviderStatus {
  const provider = process.env.AI_PROVIDER ?? "none";
  const hasOpenAI = Boolean(process.env.OPENAI_API_KEY);
  const hasGemini = Boolean(process.env.GEMINI_API_KEY);
  const hasAnthropic = Boolean(process.env.ANTHROPIC_API_KEY);

  if (
    provider === "none" ||
    (!hasOpenAI && !hasGemini && !hasAnthropic)
  ) {
    return {
      isConfigured: false,
      providerName: "Chưa cấu hình",
      messageVi:
        "AI Companion đang ở trạng thái chưa kết nối API key. Vui lòng cấu hình AI_PROVIDER và key ở server để bật hội thoại AI thực tế.",
    };
  }

  return {
    isConfigured: true,
    providerName: provider,
    messageVi: `Đã kết nối AI Provider: ${provider}`,
  };
}

export async function generateTutorReply(
  _req: AIChatRequest
): Promise<AIChatResponse> {
  void _req;
  const status = getAIProviderStatus();
  if (!status.isConfigured) {
    return {
      configured: false,
      reply: "",
      notice: status.messageVi,
    };
  }

  // Server-only live provider hook (Phase 3 implementation)
  return {
    configured: false,
    reply: "",
    notice:
      "AI Companion đầy đủ thuộc Phase 3. Hiện hệ thống chỉ trả lời khi module AI Phase 3 được kích hoạt.",
  };
}
