import type { ProfileForPrompt } from "../../types/user";

const BUDGET_LABEL: Record<string, string> = {
  低: "低（<300 元）",
  中: "中（300-800 元）",
  高: "高（>800 元）",
};

/**
 * 生成注入 system prompt 的用户档案片段。
 * 没有任何有效偏好时返回空字符串。
 */
export function buildProfileInjection(profile: ProfileForPrompt | null | undefined): string {
  if (!profile) return "";

  const lines: string[] = [];
  if (profile.audience?.length) lines.push(`- 受众：${profile.audience.join("、")}`);
  if (profile.budget) lines.push(`- 预算：${BUDGET_LABEL[profile.budget] ?? profile.budget}`);
  if (profile.duration) lines.push(`- 时长：${profile.duration}`);
  if (profile.interests?.length) lines.push(`- 兴趣：${profile.interests.join("、")}`);
  if (profile.visitedPosts?.length) {
    lines.push(`- 最近浏览：[${profile.visitedPosts.join(", ")}]`);
  }

  if (lines.length === 0) return "";

  return `用户档案：
${lines.join("\n")}

请针对这些偏好优化回答，自然结合即可（例如"你上次提到带孩子…"），不要生硬复述全部字段。`;
}
