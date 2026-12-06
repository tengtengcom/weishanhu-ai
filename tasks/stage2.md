# Stage 2：内容层 — 30 篇攻略 + 向量化

## 目标

把 `content/posts/` 下的 Markdown 攻略文章变成站内搜索和 RAG 检索的基础，向量化后存 pgvector/ChromaDB。

## 前置

- Stage 1 已完成（Next.js 跑起来）
- `content/posts/` 下至少有 5 篇示例 Markdown（本仓库已提供 3 篇样例）
- Python 3.11+ 环境（用于 RAG 后端）

## Prompts（按顺序发给 Trae AI）

### Prompt 2.1：建内容模型

```
在 src/types/post.ts 定义 Post 类型：

interface Post {
  slug: string              // URL 路径（英文短横线）
  title: string             // 中文标题
  description: string       // meta description（155 字内）
  tags: string[]            // 标签数组
  coverImage?: string       // 封面图路径
  publishDate: string       // ISO 日期
  readingTime: number       // 分钟
  audience: string[]        // 目标受众：["亲子","情侣","摄影","老人","学生"]
  budget: string            // "低","中","高"
  duration: string          // "半天","1天","2天3晚"
  cta: {                    // 变现 CTA
    text: string            // 按钮文案
    url: string             // 携程/美团联盟链接占位
  }
  body: string              // Markdown 正文（不含 frontmatter）
}

同时写一个 frontmatter schema 到 src/lib/posts/frontmatter.ts，
从 Markdown frontmatter 解析出 Post。

在 src/lib/posts/loader.ts 用 gray-matter 加载 content/posts/*.md，
导出 getAllPosts() 和 getPostBySlug(slug) 两个函数。

package.json 加依赖 gray-matter，跑一次验证能加载 content/posts/ 下所有文章。
```

### Prompt 2.2：写帖子路由

```
写 src/app/posts/page.tsx（列表页）：
- 顶部筛选器：受众 / 预算 / 时长（用 URL query 参数，客户端 filter）
- 卡片列表：每张卡片显示 coverImage、title、tags、CTA 按钮
- 分页（每页 12 篇）
- 使用 Next.js generateStaticParams，SSG 生成所有页面

写 src/app/post/[slug]/page.tsx（详情页）：
- 顶部：title + meta（发布日、阅读时长、受众标签）
- 正文：用 next-mdx 或 @mdx-js/react 渲染 Markdown，支持代码块/表格/图片
- 底部：CTA 按钮 + 相关文章推荐（按 tags 交集）
- SEO：next/head 里输出 title、description、og:image、JSON-LD (Article 类型)

不要装额外 Markdown 库，优先用 next-mdx-remote。
```

### Prompt 2.3：写示例内容

```
我已在 content/posts/ 下放了 3 篇真实攻略模板（weishan-dao-2day.md, weishan-dao-huahua.md, weishan-island-family.md）。

请你参考这 3 篇的风格和结构，再写 27 篇，覆盖以下主题：
- 荷花观赏季节指南（6-8 月专题）
- 微山岛红色旅游
- 京杭大运河微山湖段
- 亲子一日游
- 情侣两日游
- 摄影出片机位大全
- 微山湖美食（全鱼宴、荷香饭、大闸蟹）
- 微山湖交通指南（高铁、大巴、自驾）
- 住宿推荐（渔家、酒店、露营）
- 最佳游玩时间/天气
- 各码头介绍（渔家水街、里阳、微山岛、运河口）
- 避坑指南（哪些船不能坐、常见套路）
- 微山湖周边景点组合（台儿庄古城、铁道游击队纪念园）

每篇要求：
- 1500-2500 字
- frontmatter 完整（slug/title/description/tags/audience/budget/duration/cta）
- 正文含 3-5 个二级标题
- 至少 1 个表格或列表
- CTA 链接用占位符 https://example.com/xxx

写完后跑一次 loader 验证 30 篇全部能被加载。
```

### Prompt 2.4：向量索引

```
在 src/lib/rag/ 下写向量索引构建脚本 scripts/build-index.ts，要求：

- 输入：content/posts/*.md 全部 30 篇
- 分块：按二级标题切分，每块 300-500 token
- Embedding：调用 bge-m3 模型（通过 SiliconFlow API 或本地部署，先用 API）
- 存储：写入 SQLite（better-sqlite3）+ JSON 序列化向量，先不上 pgvector（简单优先）
- 每条记录包含：chunkId, postSlug, sectionTitle, content, embedding(1024d), metadata
- 输出：data/vector-index.sqlite + 控制台打印索引统计

运行方式：npm run build:index

第一次跑应该：
1. 加载 30 篇 Markdown
2. 分块后约 300-500 个 chunk
3. 调用 embedding API 生成向量（走 SiliconFlow 免费额度 or 本地 bge-m3）
4. 写入 SQLite
```

### Prompt 2.5：验证 & 提交

```
1. 访问 /posts 页面，确认 30 篇文章列表可加载
2. 随机打开 3 篇详情页，确认 Markdown 渲染正确
3. 运行 npm run build:index，确认向量索引构建成功
4. git add . && git commit -m "stage2: content + vector index"
```

## 验收标准

- [ ] 30 篇文章全部在 `/posts` 页面显示
- [ ] 每篇详情页能渲染 Markdown（表格/代码/图片）
- [ ] SEO：查看源代码，`<meta name="description">` 和 JSON-LD 存在
- [ ] `npm run build:index` 成功，`data/vector-index.sqlite` 生成
- [ ] SQLite 里有 300-500 条 chunk 记录
- [ ] 移动端访问详情页，字体大小不错乱
- [ ] `git log` 有 stage2 commit

## 内容素材参考

我已在 `content/posts/` 放了 3 篇种子文章（真实价格、真实避坑），你写新文章时：
- 价格保持一致：一票通 160 元、微山岛 130 元、湿地公园 40 元、进岛轮渡 30 元、小木船 100 元/趟、大木船 260 元/趟、观光船 300 元/趟
- 不要编造未公开的数据
- 不要推荐具体船家名字（用"当地船家"、"渔家"等泛化表达）
- CTA 用携程微山湖门票页占位：`https://example.com/weishan-cps`

## 常见坑

- Markdown 中文标题里不要用破折号"-"，用"—"或空格
- frontmatter 里日期用 ISO 格式 `2026-12-06`
- tags 数组不要中文空格
- 向量模型选错会导致后续 RAG 精度崩，先用 bge-m3（硅基流动 API），别用 openai ada-002
