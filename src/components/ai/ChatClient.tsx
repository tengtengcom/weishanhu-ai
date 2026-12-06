"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import GithubSlugger from "github-slugger";
import { track } from "@/lib/analytics";
import { extractPreferences } from "@/lib/user/extractor";
import {
  createEmptyProfile,
  mergeProfile,
  toPromptProfile,
  useUserProfile,
} from "@/lib/user/profile";

interface Citation {
  index: number;
  postSlug: string;
  postTitle: string;
  sectionTitle: string;
  anchor: string;
  score: number;
}

interface UiMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  citations?: Citation[];
}

const PRESET_QUESTIONS = [
  "带 3 岁孩子玩几天合适？",
  "预算 500 元能玩什么？",
  "荷花什么时候最美？",
];

/** rehype-slug 用 github-slugger 生成标题 id，这里保持一致 */
function anchorId(anchor: string): string {
  if (!anchor) return "";
  return new GithubSlugger().slug(anchor);
}

export default function ChatClient() {
  const [messages, setMessages] = useState<UiMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const idRef = useRef(0);
  const restoredRef = useRef(false);
  const chatStartedRef = useRef(false);

  // 首次挂载时上报 chat_session_start（整个会话只报一次）
  useEffect(() => {
    if (chatStartedRef.current) return;
    chatStartedRef.current = true;
    track("chat_session_start");
  }, []);

  const { profile, ready, updateProfile, addChatMessage, clearChatHistory } = useUserProfile();

  // 从档案恢复最近对话（不含引用角标）
  useEffect(() => {
    if (!ready || restoredRef.current || !profile) return;
    restoredRef.current = true;
    const history = profile.chatHistory
      .filter((message) => message.role !== "system")
      .slice(-12);
    if (history.length > 0) {
      setMessages(
        history.map((message, index) => ({
          id: `history-${index}`,
          role: message.role === "assistant" ? "assistant" : "user",
          content: message.content,
        })),
      );
    }
  }, [ready, profile]);

  useEffect(() => {
    const node = scrollRef.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [messages, loading]);

  function nextId(prefix: string): string {
    idRef.current += 1;
    return `${prefix}-${idRef.current}`;
  }

  async function send(text: string) {
    const question = text.trim();
    if (!question || loading) return;

    setError(null);
    const userMessage: UiMessage = {
      id: nextId("u"),
      role: "user",
      content: question,
    };
    const nextMessages = [...messages, userMessage];
    setMessages(nextMessages);
    setInput("");
    setLoading(true);

    // 先从这句话里抽取偏好，更新档案并带给后端
    const patch = extractPreferences(nextMessages);
    const mergedProfile = mergeProfile(profile ?? createEmptyProfile(), patch);
    updateProfile(patch);
    addChatMessage({ role: "user", content: question });

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: nextMessages.map(({ role, content }) => ({ role, content })),
          profile: toPromptProfile(mergedProfile),
        }),
      });
      const data = (await response.json()) as {
        content?: string;
        citations?: Citation[];
        error?: string;
      };

      if (!response.ok) {
        setError(data.error ?? `请求失败（${response.status}）`);
        return;
      }

      const answer = data.content ?? "";
      setMessages([
        ...nextMessages,
        {
          id: nextId("a"),
          role: "assistant",
          content: answer,
          citations: data.citations ?? [],
        },
      ]);
      addChatMessage({ role: "assistant", content: answer });
    } catch {
      setError("网络异常，请检查网络后重试");
    } finally {
      setLoading(false);
    }
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void send(input);
    }
  }

  function clearChat() {
    setMessages([]);
    setError(null);
    clearChatHistory();
  }

  const preferenceSummary = (() => {
    if (!profile) return "";
    const parts: string[] = [];
    if (profile.audience?.length) parts.push(profile.audience.join("、"));
    if (profile.budget) parts.push(`预算${profile.budget}`);
    if (profile.duration) parts.push(profile.duration);
    if (profile.interests.length > 0) parts.push(profile.interests.slice(0, 3).join("、"));
    return parts.join(" · ");
  })();

  return (
    <div className="mx-auto flex h-[calc(100dvh-8.5rem)] max-w-3xl flex-col px-4 py-4 sm:px-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-900">AI 助手</h1>
          <p className="text-xs text-gray-400">基于 30 篇微山湖攻略回答问题，回答附带引用来源</p>
          {preferenceSummary ? (
            <p className="mt-1 text-xs text-teal-600">已记住你的偏好：{preferenceSummary}</p>
          ) : null}
        </div>
        <button
          type="button"
          onClick={clearChat}
          className="rounded-lg border border-gray-200 px-3 py-1.5 text-sm text-gray-600 transition-colors hover:bg-gray-50"
        >
          清除对话
        </button>
      </div>

      <div
        ref={scrollRef}
        className="mt-4 flex-1 space-y-4 overflow-y-auto rounded-2xl border border-gray-100 bg-gray-50/60 p-4"
      >
        {messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <div className="text-4xl">🌊</div>
            <p className="mt-3 text-sm text-gray-500">
              你好，我是微山湖 AI 助手。试试问我：
            </p>
            <div className="mt-4 flex w-full max-w-md flex-col gap-2">
              {PRESET_QUESTIONS.map((question) => (
                <button
                  key={question}
                  type="button"
                  onClick={() => void send(question)}
                  className="rounded-xl border border-teal-100 bg-white px-4 py-2.5 text-sm text-teal-700 transition-colors hover:border-teal-300 hover:bg-teal-50"
                >
                  {question}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((message) =>
            message.role === "user" ? (
              <div key={message.id} className="flex justify-end">
                <div className="max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-br-sm bg-teal-600 px-4 py-2.5 text-sm leading-relaxed text-white">
                  {message.content}
                </div>
              </div>
            ) : (
              <div key={message.id} className="flex flex-col items-start">
                <div className="max-w-[92%] whitespace-pre-wrap rounded-2xl rounded-bl-sm bg-white px-4 py-3 text-sm leading-relaxed text-gray-700 shadow-sm">
                  {message.content}
                </div>
                {message.citations && message.citations.length > 0 ? (
                  <div className="mt-2 flex max-w-[92%] flex-wrap gap-1.5">
                    {message.citations.map((citation) => {
                      const hash = anchorId(citation.anchor);
                      return (
                        <Link
                          key={`${message.id}-${citation.index}`}
                          href={`/post/${citation.postSlug}${hash ? `#${encodeURIComponent(hash)}` : ""}`}
                          className="rounded-full bg-teal-50 px-2.5 py-1 text-xs text-teal-700 transition-colors hover:bg-teal-100"
                          title={`${citation.postTitle} · ${citation.sectionTitle}（相似度 ${citation.score}）`}
                        >
                          [{citation.index}] {citation.postTitle}
                        </Link>
                      );
                    })}
                  </div>
                ) : null}
              </div>
            ),
          )
        )}

        {loading ? (
          <div className="flex justify-start">
            <div className="rounded-2xl rounded-bl-sm bg-white px-4 py-3 text-sm text-gray-400 shadow-sm">
              正在翻阅攻略库…
            </div>
          </div>
        ) : null}
      </div>

      {error ? (
        <div className="mt-2 rounded-lg border border-red-100 bg-red-50 px-3 py-2 text-sm text-red-600">
          {error}
        </div>
      ) : null}

      <div className="mt-3 flex items-end gap-2">
        <textarea
          value={input}
          onChange={(event) => setInput(event.target.value)}
          onKeyDown={handleKeyDown}
          rows={1}
          placeholder="问我微山湖怎么玩，Enter 发送，Shift+Enter 换行"
          className="max-h-32 min-h-[44px] flex-1 resize-y rounded-xl border border-gray-200 px-3 py-2.5 text-sm text-gray-800 outline-none transition-colors focus:border-teal-400"
        />
        <button
          type="button"
          onClick={() => void send(input)}
          disabled={loading || input.trim().length === 0}
          className="h-11 shrink-0 rounded-xl bg-teal-600 px-5 text-sm font-medium text-white transition-colors hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {loading ? "思考中" : "发送"}
        </button>
      </div>
      <p className="mt-2 text-center text-xs text-gray-400">
        AI 生成内容仅供参考，票价与开放时间以景区官方公示为准
      </p>
    </div>
  );
}
