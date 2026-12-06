/**
 * DeepSeek 对话接口（OpenAI 兼容），直接用原生 fetch，不引入 SDK。
 */

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export class LlmError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(message: string, status = 502, code = "llm_error") {
    super(message);
    this.name = "LlmError";
    this.status = status;
    this.code = code;
  }
}

const DEFAULT_ENDPOINT = "https://api.deepseek.com/chat/completions";
const DEFAULT_MODEL = "deepseek-chat";
const TIMEOUT_MS = 30_000;

async function requestOnce(messages: ChatMessage[]): Promise<string> {
  const apiKey = process.env.DEEPSEEK_API_KEY?.trim();
  if (!apiKey) {
    throw new LlmError(
      "AI 服务未配置：请在 .env.local 中填写 DEEPSEEK_API_KEY",
      503,
      "missing_api_key",
    );
  }

  const endpoint = process.env.DEEPSEEK_BASE_URL?.trim() || DEFAULT_ENDPOINT;
  const model = process.env.DEEPSEEK_MODEL?.trim() || DEFAULT_MODEL;

  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages,
      temperature: 0.3,
      max_tokens: 1024,
      stream: false,
    }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    if (response.status === 429) {
      throw new LlmError("AI 服务繁忙（限流），请稍后再试", 429, "rate_limited");
    }
    throw new LlmError(
      `AI 服务返回异常（${response.status}）：${detail.slice(0, 200)}`,
      502,
      "upstream_error",
    );
  }

  const json = (await response.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  const content = json.choices?.[0]?.message?.content?.trim();
  if (!content) {
    throw new LlmError("AI 服务返回了空内容", 502, "empty_response");
  }
  return content;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * 调用 DeepSeek 对话接口。
 * 超时 30 秒；网络错误 / 429 / 5xx 自动重试 1 次。
 */
export async function chatCompletion(messages: ChatMessage[]): Promise<string> {
  try {
    return await requestOnce(messages);
  } catch (error) {
    const retryable =
      error instanceof LlmError
        ? error.code === "rate_limited" ||
          (error.code === "upstream_error" && error.status >= 500)
        : true;

    if (!retryable) throw error;

    await sleep(800);
    try {
      return await requestOnce(messages);
    } catch (retryError) {
      if (retryError instanceof LlmError) throw retryError;
      const reason = (retryError as Error).name === "TimeoutError" ? "超时" : "网络异常";
      throw new LlmError(`AI 服务调用失败（${reason}），请稍后重试`, 502, "network_error");
    }
  }
}
