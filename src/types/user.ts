import type { Message } from "./message";

/** 用户档案（匿名，存 localStorage，无需注册） */
export interface UserProfile {
  /** 匿名会话 ID（cookie/localStorage），不暴露到 URL */
  sessionId: string;
  /** 受众：["亲子","情侣","摄影","老人","学生"] */
  audience?: string[];
  /** 预算档位："低"(<300) / "中"(300-800) / "高"(>800) */
  budget?: string;
  /** 时长："半天" / "1天" / "2天3晚" */
  duration?: string;
  /** 兴趣标签：["荷花","红色旅游","美食","摄影"] */
  interests: string[];
  /** 看过的文章 slug */
  visitedPosts: string[];
  /** 对话历史（滚动保留最近 20 轮） */
  chatHistory: Message[];
  createdAt: string;
  updatedAt: string;
}

/** 注入 prompt 时只需要偏好字段（服务端校验后用） */
export interface ProfileForPrompt {
  audience?: string[];
  budget?: string;
  duration?: string;
  interests?: string[];
  visitedPosts?: string[];
}
