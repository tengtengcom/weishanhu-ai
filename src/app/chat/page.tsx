import type { Metadata } from "next";
import ChatClient from "@/components/ai/ChatClient";

export const metadata: Metadata = {
  title: "AI 助手",
  description:
    "用自然语言问微山湖怎么玩：AI 基于 30 篇真实攻略给出带引用的回答，覆盖荷花、微山岛、交通、住宿、美食与预算。",
  alternates: { canonical: "/chat" },
};

export default function ChatPage() {
  return <ChatClient />;
}
