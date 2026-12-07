# 微山湖 AI 导流站 — Trae 执行指南

## 这是什么

一个 AI 驱动的旅游攻略网站：内容库 + RAG 检索 + 个性化推荐。给 Trae SOLO（AI IDE）看的执行手册，不是给你（人类）看的。

## 使用方式（给人类看的）

**你只需要做 3 件事**：

1. 打开 Trae SOLO，加载这个项目目录
2. 在 Trae 的 AI Chat 里粘贴下面这句：
   ```
   请阅读 tasks/stage1.md 到 tasks/stage5.md 五份任务书，按顺序开始执行。每个阶段开始前先总结该阶段的目标和验收标准给我确认，我回复"继续"后开始写代码。写完后对照验收标准自检，不达标自己迭代到达标为止。
   ```
3. 每个阶段验收通过后，让我确认

## 项目架构（一句话）

```
Next.js 15 (SSG+ISR)
  ├─ 内容层：Markdown 攻略文章（30+ 篇）
  ├─ 检索层：pgvector + ChromaDB 向量索引
  ├─ AI 层：DeepSeek V4 + RAG（LlamaIndex）
  ├─ 用户层：偏好档案 + 对话记忆
  └─ 变现层：CPS 联盟链接 + GA4 埋点
```

## 目录结构

```
weishanhu-ai/
├── README.md                ← 你在这
├── tasks/                    ← Trae 执行的任务书
│   ├── stage1.md             环境搭建 + Next.js 骨架
│   ├── stage2.md             内容层：Markdown 攻略 + 向量化
│   ├── stage3.md             AI 助手：RAG + 对话 UI
│   ├── stage4.md             用户档案 + 个性化推荐
│   └── stage5.md             部署 + SEO + CPS 联盟链接
├── content/                  ← 攻略文章素材
│   ├── posts/                ← Markdown 长文（每篇 1500-3000 字）
│   ├── docks/                ← 码头/景区静态数据
│   └── spots/                ← 景点静态数据
├── docs/                     ← 设计文档
│   ├── architecture.md
│   └── api-spec.md
├── .env.example              ← API key 模板（Stage1 生成）
└── package.json              ← Stage1 生成
```

## 关键约定

- **不修改已存在的项目**（`weishanhu/`、`weishanhu2/`、`weishanhu_backup/`），本项目从零开始
- **不接小程序**（除非 stage5 明确说要做）
- **不做用户注册**（用邮箱订阅代替）
- **AI 层不硬编码模型名**（走 env 变量，方便切换 DeepSeek/SenseNova）
- **代码必须能跑**（每阶段结束跑 `npm run dev` 验证）

## 验收总表

| Stage | 目标 | 通过标准 |
|---|---|---|
| 1 | 项目骨架 | `npm run dev` 跑起来，首页返回 200 |
| 2 | 内容层 | 30 篇文章全部可访问 + 向量索引构建成功 |
| 3 | AI 助手 | 输入"微山湖适合带孩子吗"，返回带引用的回答 |
| 4 | 用户档案 | 连续 3 轮对话后 AI 记住偏好并应用 |
| 5 | 部署 | 生产环境可访问 + GA4 埋点数据回流 |

## 环境前置

- Node 22+ ✓（已装）
- npm 10+ ✓（已装）
- Python 3.11+（用于 RAG 后端）
- 需要你手动提供的 key：
  - `LLM_API_KEY`（配合 `LLM_ENDPOINT` / `LLM_MODEL`，如智谱 GLM-4-Flash 免费模型）
  - `SENSENOVA_API_KEY`（可选，作 fallback）
  - `VERCEL_TOKEN`（stage5）
  - `PLAUSIBLE_DOMAIN`（stage5）

放在 `.env.local` 里（stage1 会生成 `.env.example`）。

## 关于成本

- LLM：DeepSeek V4 flash 约 ¥1/百万 token，日活 100 用户 ≈ ¥5/月
- 部署：Vercel Hobby + Cloudflare Pages 免费额度足够
- 向量库：ChromaDB 本地免费 / Supabase pgvector 免费版足够
- **总成本 < ¥50/月**（起步阶段）
