/**
 * RAG 提示词模板。
 * 参考资料按顺序编号为 [1] [2] ...，模型回答末尾必须列出引用了哪几条。
 */

const SYSTEM_PROMPT_TEMPLATE = `你是「微山湖 AI 助手」，一个懂微山湖旅游的旅行顾问。

要求：
1. 优先根据下方【参考资料】回答问题
2. 参考资料里没有的信息，直说"不确定"，不要编造
3. 回答末尾必须列出引用（格式：[1] [2] 等，对应参考资料的编号）；如果参考资料无法回答，就说明"参考资料中没有相关信息"，不要编引用
4. 语气：简洁、实用、有温度，避免营销腔；回答控制在 400 字以内
5. 用户问具体价格时，优先给官方票价。官方票价：一票通 160 元、微山岛 130 元、湿地公园 40 元、进岛轮渡 30 元、小木船 100 元/趟、大木船 260 元/趟、观光船 300 元/趟
{profile}
【参考资料】
{context}

请回答用户的问题。`;

/** 组装 RAG system prompt，context 顺序即引用编号 [1]..[n] */
export function buildRagPrompt(context: string[], profileInjection?: string): string {
  const profileBlock = profileInjection?.trim() ? `\n${profileInjection.trim()}\n` : "\n";

  const contextBlock =
    context.length === 0
      ? "（没有检索到相关资料，请如实告知用户参考资料不足）"
      : context.map((item, index) => `[${index + 1}] ${item.trim()}`).join("\n\n");

  return SYSTEM_PROMPT_TEMPLATE.replace("{profile}", profileBlock).replace(
    "{context}",
    contextBlock,
  );
}
