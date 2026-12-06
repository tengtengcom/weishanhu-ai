# Stage 3：AI 助手 — RAG + 对话 UI

## 目标

接入 DeepSeek V4，用户可以在 `/chat` 页面自然语言提问，AI 返回基于攻略库的带引用回答。

## 前置

- Stage 2 已完成（向量索引已构建）
- `.env.local` 里 `DEEPSEEK_API_KEY` 已填

## Prompts（按顺序发给 Trae AI）

### Prompt 3.1：建 RAG 检索器

```
在 src/lib/rag/retriever.ts 写向量检索函数：

function retrieve(query: string, topK: number = 6): Promise<Chunk[]>

- 用 query 做 embedding（和 stage2 同一模型）
- 从 data/vector-index.sqlite 加载向量
- 计算余弦相似度，返回 topK 个 chunk
- 每个 chunk 返回：{content, sourcePost, sourceSection, score}

依赖 better-sqlite3。写入 package.json。

不要装 langchain、llamaindex 之类的框架，直接用原生 fetch + math，代码量小可控。
```

### Prompt 3.2：写 RAG 提示词模板

```
在 src/lib/rag/prompt.ts 写 system prompt 模板：

const SYSTEM_PROMPT = `你是「微山湖 AI 助手」，一个懂微山湖旅游的旅行顾问。

要求：
1. 优先根据下方【参考资料】回答问题
2. 参考资料里没有的信息，直说"不确定"，不要编造
3. 回答末尾必须列出引用（格式：[1] [2] 等，对应参考资料的编号）
4. 语气：简洁、实用、有温度，避免营销腔
5. 用户问具体价格时，优先给官方票价；官方票价：一票通 160 元、微山岛 130 元、湿地公园 40 元、进岛轮渡 30 元、小木船 100 元/趟、大木船 260 元/趟、观光船 300 元/趟

【参考资料】
{context}

请回答用户的问题。`

导出 function buildRagPrompt(context: string[]): string
```

### Prompt 3.3：DeepSeek API 调用

```
在 src/lib/llm/deepseek.ts 写调用函数：

async function chatCompletion(messages: Message[]): Promise<string>

- 走 OpenAI 兼容 API：POST https://api.deepseek.com/chat/completions
- 模型：deepseek-chat
- 温度：0.3（回答稳定）
- max_tokens：1024
- API key 从 env 读取
- 超时 30s，失败重试 1 次
- 返回纯字符串内容

不要装 openai SDK，直接 fetch。
```

### Prompt 3.4：AI Chat API Route

```
在 src/app/api/chat/route.ts 写 POST handler：

输入 JSON：
{
  messages: [{ role: "user" | "assistant" | "system", content: string }],
  sessionId?: string   // 可选，用于 stage4 记忆
}

流程：
1. 取最后一条 user 消息作为 query
2. 调 retriever.retrieve(query, 6) 拿到参考 chunk
3. 组装 RAG prompt（system + context + history + user）
4. 调 deepseek chatCompletion
5. 返回 JSON：
   {
     content: string,       // AI 回答
     citations: [{postSlug, sectionTitle, score}]  // 引用来源
   }

支持 streaming（返回 SSE 或 chunked response），如果太复杂，先做非流式。
```

### Prompt 3.5：Chat UI

```
在 src/app/chat/page.tsx 写对话界面：

- 移动端适配，全屏对话布局
- 顶部标题：「AI 助手」+ 清除对话按钮
- 消息列表：用户消息右对齐（蓝色气泡）、AI 消息左对齐（灰色气泡）
- 消息气泡下方显示引用角标 [1][2]，点击跳转到对应攻略详情页
- 底部输入框 + 发送按钮（Enter 发送，Shift+Enter 换行）
- 首次访问显示 3 条预设问题：
  "带 3 岁孩子玩几天合适？"
  "预算 500 元能玩什么？"
  "荷花什么时候最美？"

用 fetch 调 /api/chat，支持简单 loading 状态（不用 SSE，非流式）。

不要装 @assistant-ui 或类似库，纯 React + Tailwind 手写。
```

### Prompt 3.6：验证 & 提交

```
1. 填好 .env.local 的 DEEPSEEK_API_KEY
2. npm run dev
3. 访问 /chat，输入"微山湖适合带孩子吗"，确认返回带 [1][2] 引用
4. 点击引用，能跳转到对应攻略详情页
5. 切换 3 个预设问题，都能得到合理回答
6. git commit -m "stage3: AI chat with RAG"
```

## 验收标准

- [ ] `/chat` 页面可访问，移动端适配
- [ ] 输入任意问题，30 秒内返回回答
- [ ] 回答末尾有引用编号，点击跳转到对应文章
- [ ] 问"微山湖 2026 荷花节时间"这类问题，回答基于 content/posts 内容
- [ ] 问超出攻略库的问题（如"东京怎么签证"），AI 说"不确定"而不是瞎编
- [ ] API 请求失败时前端有错误提示，不白屏
- [ ] 单轮对话 token 消耗 < 5000（用 DeepSeek flash 约 ¥0.01）

## 常见坑

- DeepSeek API 有时 429（限流），前端要有友好提示
- 向量检索分数低于 0.3 时，说明参考资料不相关，应该直说"没有相关信息"，不要硬答
- 引用角标的锚点定位要用 postSlug + sectionTitle，不要只做 postSlug 跳首页

## 成本估算

单次对话约 3000 token（含参考），DeepSeek flash 约 ¥0.01/次。
日活 100 用户 × 5 次对话 = 500 次/日 ≈ ¥5/日 ≈ ¥150/月。
