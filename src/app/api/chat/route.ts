import { retrieve, getRelevanceThreshold } from "@/lib/rag/retriever";
import { buildRagPrompt } from "@/lib/rag/prompt";
import { buildProfileInjection } from "@/lib/user/injection";
import { chatCompletion, LlmError, type ChatMessage } from "@/lib/llm/deepseek";
import type { ProfileForPrompt } from "@/types/user";

interface ChatRequestBody {
  messages?: { role?: string; content?: string }[];
  sessionId?: string;
  profile?: ProfileForPrompt;
}

const MAX_MESSAGES = 20;
const MAX_CONTENT_LENGTH = 2000;
const RETRIEVE_TOP_K = 6;
const HISTORY_TURNS = 6;

const ALLOWED_AUDIENCE = ["亲子", "情侣", "摄影", "老人", "学生"];
const ALLOWED_BUDGET = ["低", "中", "高"];

const NO_RELEVANT_ANSWER =
  "抱歉，攻略库里暂时没有找到和这个问题直接相关的信息。你可以换个问法，或者问我微山湖的荷花观赏时间、微山岛怎么玩、交通住宿、美食和预算这类问题。";

function sanitizeProfile(input: unknown): ProfileForPrompt | undefined {
  if (!input || typeof input !== "object") return undefined;
  const raw = input as Record<string, unknown>;

  const audience = Array.isArray(raw.audience)
    ? raw.audience
        .map(String)
        .filter((item) => ALLOWED_AUDIENCE.includes(item))
        .slice(0, 5)
    : undefined;

  const budget =
    typeof raw.budget === "string" && ALLOWED_BUDGET.includes(raw.budget)
      ? raw.budget
      : undefined;

  const duration =
    typeof raw.duration === "string" && /^[^<>\n]{1,10}$/.test(raw.duration)
      ? raw.duration
      : undefined;

  const interests = Array.isArray(raw.interests)
    ? raw.interests
        .map(String)
        .filter((item) => item.length > 0 && item.length <= 12)
        .slice(0, 8)
    : undefined;

  const visitedPosts = Array.isArray(raw.visitedPosts)
    ? raw.visitedPosts
        .map(String)
        .filter((item) => /^[a-z0-9-]{1,80}$/.test(item))
        .slice(0, 10)
    : undefined;

  const profile: ProfileForPrompt = {
    audience: audience?.length ? audience : undefined,
    budget,
    duration,
    interests: interests?.length ? interests : undefined,
    visitedPosts: visitedPosts?.length ? visitedPosts : undefined,
  };

  const hasAny = Boolean(
    profile.audience || profile.budget || profile.duration || profile.interests || profile.visitedPosts,
  );
  return hasAny ? profile : undefined;
}

function sanitizeMessages(input: ChatRequestBody["messages"]): ChatMessage[] {
  if (!Array.isArray(input)) return [];
  return input
    .filter(
      (message): message is { role: ChatMessage["role"]; content: string } =>
        Boolean(message) &&
        ["user", "assistant", "system"].includes(String(message.role)) &&
        typeof message.content === "string" &&
        message.content.trim().length > 0,
    )
    .map((message) => ({
      role: message.role,
      content: message.content.trim().slice(0, MAX_CONTENT_LENGTH),
    }))
    .slice(-MAX_MESSAGES);
}

export async function POST(request: Request) {
  let body: ChatRequestBody;
  try {
    body = (await request.json()) as ChatRequestBody;
  } catch {
    return Response.json({ error: "请求体不是合法的 JSON" }, { status: 400 });
  }

  const messages = sanitizeMessages(body.messages);
  const lastUserMessage = [...messages].reverse().find((message) => message.role === "user");
  if (!lastUserMessage) {
    return Response.json({ error: "缺少用户消息" }, { status: 400 });
  }

  let chunks;
  try {
    chunks = await retrieve(lastUserMessage.content, RETRIEVE_TOP_K);
  } catch (error) {
    return Response.json(
      { error: `知识库检索失败：${(error as Error).message}` },
      { status: 503 },
    );
  }

  const threshold = getRelevanceThreshold();
  const seen = new Set<string>();
  const relevant = chunks
    .filter((chunk) => chunk.score >= threshold)
    .filter((chunk) => {
      const key = `${chunk.postSlug}|${chunk.anchor || chunk.sectionTitle}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });

  if (relevant.length === 0) {
    return Response.json({ content: NO_RELEVANT_ANSWER, citations: [] });
  }

  const systemPrompt = buildRagPrompt(
    relevant.map((chunk) => chunk.content),
    buildProfileInjection(sanitizeProfile(body.profile)),
  );
  const history = messages.slice(0, -1).slice(-HISTORY_TURNS);
  const llmMessages: ChatMessage[] = [
    { role: "system", content: systemPrompt },
    ...history,
    lastUserMessage,
  ];

  let content: string;
  try {
    content = await chatCompletion(llmMessages);
  } catch (error) {
    if (error instanceof LlmError) {
      return Response.json(
        { error: error.message, code: error.code },
        { status: error.status },
      );
    }
    return Response.json({ error: "AI 服务暂时不可用，请稍后重试" }, { status: 502 });
  }

  const citations = relevant.map((chunk, index) => ({
    index: index + 1,
    postSlug: chunk.postSlug,
    postTitle: chunk.postTitle,
    sectionTitle: chunk.sectionTitle,
    anchor: chunk.anchor,
    score: Number(chunk.score.toFixed(3)),
  }));

  return Response.json({ content, citations });
}
