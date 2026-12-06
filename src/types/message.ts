// TODO: Stage 3 实现 Message 类型
export interface Message {
  role: "user" | "assistant" | "system";
  content: string;
}
