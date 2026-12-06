import type { Post } from "../../types/post";

/**
 * 全站根地址：开发 fallback 到 localhost:3000，
 * 生产部署时由 METADATA_BASE 环境变量控制（与 layout.tsx / sitemap.ts / robots.ts 保持一致）。
 */
export const SITE_URL =
  process.env.METADATA_BASE?.trim().replace(/\/$/, "") || "http://localhost:3000";

/* ============================================================
 * Article —— 单篇攻略的文章结构化数据
 * ============================================================ */

/** 文章结构化数据（schema.org Article） */
export function articleJsonLd(post: Post) {
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.title,
    description: post.description,
    image: post.coverImage ? [new URL(post.coverImage, SITE_URL).toString()] : undefined,
    datePublished: post.publishDate,
    dateModified: post.publishDate,
    author: { "@type": "Organization", name: "微山湖 AI 智能攻略" },
    publisher: { "@type": "Organization", name: "微山湖 AI 智能攻略" },
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": `${SITE_URL}/post/${post.slug}`,
    },
    keywords: post.tags.join(","),
    articleSection: post.tags[0],
  };
}

/* ============================================================
 * TouristDestination —— 微山湖作为旅游目的地的固定声明
 * 每篇文章都带一份，强化微山湖作为实体地点的搜索引擎理解
 * ============================================================ */

/**
 * 微山湖核心信息（GPS：山东省济宁市微山县）
 * 所有文章的 TouristDestination JSON-LD 都共用这组常量，
 * 让 Google / Bing / 百度 在多篇文章之间建立"这都是关于同一个湖"的实体关联。
 */
const WEISHANHU_CORE = {
  name: "微山湖",
  alternateName: "微山湖旅游区",
  description:
    "中国北方最大的淡水湖，位于山东省济宁市微山县，是国家 5A 级旅游景区，世界文化遗产京杭大运河的重要节点。以夏季荷花、秋季芦花、冬季候鸟著称，同时也是铁道游击队红色旅游目的地。",
  geo: {
    "@type": "GeoCoordinates",
    latitude: 34.75,
    longitude: 116.72,
  },
  url: `${SITE_URL}/posts`,
  sameAs: [
    "https://baike.baidu.com/item/微山湖",
    "https://zh.wikipedia.org/wiki/微山湖",
  ],
  amenityFeature: [
    {
      "@type": "LocationFeatureSpecification",
      name: "门票",
      value: "微山湖旅游区通票约 160 元，微山岛免费上岛、岛内观光车另计",
    },
    {
      "@type": "LocationFeatureSpecification",
      name: "餐饮",
      value: "全鱼宴、渔家菜、湖鲜为主，码头周边和微山岛都有农家菜馆",
    },
    {
      "@type": "LocationFeatureSpecification",
      name: "停车",
      value: "主要码头（渔码头、微山岛码头）和景区大门均有免费/收费停车场",
    },
    {
      "@type": "LocationFeatureSpecification",
      name: "WiFi",
      value: "大部分酒店和热门渔家提供 WiFi，岛上部分区域信号偏弱",
    },
    {
      "@type": "LocationFeatureSpecification",
      name: "游船",
      value: "大轮渡 30-50 元/人上微山岛，小木船 100 元起按趟计费",
    },
    {
      "@type": "LocationFeatureSpecification",
      name: "景区等级",
      value: "国家 5A 级旅游景区",
    },
  ],
};

/** 微山湖旅游目的地结构化数据（schema.org TouristDestination） */
export function touristDestinationJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "TouristDestination",
    ...WEISHANHU_CORE,
    tourType: ["荷花观赏", "红色旅游", "文化旅游", "亲子旅游", "摄影旅游"],
    includesAttraction: [
      { "@type": "TouristAttraction", name: "微山岛" },
      { "@type": "TouristAttraction", name: "微山湖红荷湿地" },
      { "@type": "TouristAttraction", name: "渔码头" },
      { "@type": "TouristAttraction", name: "大运河微山段" },
      { "@type": "TouristAttraction", name: "铁道游击队纪念园" },
    ],
  };
}

/* ============================================================
 * FAQPage —— 从 Markdown 正文自动抽取的问答对
 * 匹配格式："## 常见问题" 段落下 `**Q：xxx**` / `A：xxx` 对
 * ============================================================ */

export interface FaqItem {
  question: string;
  answer: string;
}

/**
 * 从 Markdown 正文中抽取"常见问题"段落。
 * 匹配规则（所有在 content/posts/*.md 中验证过）：
 *   1. 找到 `## 常见问题` 标题
 *   2. 截取到下一个 `## ` 或文末
 *   3. 按行识别 `**Q：...**` 作为问题，紧随其后的 `A：...` 作为回答
 * 返回数组为空说明这篇文章没有 FAQ 段落（不渲染 FAQPage JSON-LD）
 */
export function extractFaqsFromMarkdown(body: string): FaqItem[] {
  // 1. 定位 FAQ 段落起点
  const faqHeaderMatch = body.match(/^##\s*常见问题\s*$/m);
  if (!faqHeaderMatch) return [];

  const faqStart = (faqHeaderMatch.index ?? 0) + faqHeaderMatch[0].length;
  const rest = body.slice(faqStart);

  // 2. 截取下一个二级标题前的内容
  const nextHeader = rest.search(/^##\s+/m);
  const faqBlock = nextHeader === -1 ? rest : rest.slice(0, nextHeader);

  // 3. 逐 Q/A 对解析：Q 行 **Q：xxx**，A 行 A：xxx
  const lines = faqBlock.split("\n");
  const faqs: FaqItem[] = [];
  let currentQ = "";

  for (const rawLine of lines) {
    const line = rawLine.trim();
    // 跳过空行
    if (!line) continue;
    // 问题行：**Q：xxx** 或 **Q:xxx**（中文/英文冒号都支持）
    const qMatch = line.match(/^\*\*Q[:：]\s*(.+?)\*\*$/);
    if (qMatch) {
      // 保存上一对（如果有）
      if (currentQ) {
        faqs.push({ question: currentQ, answer: "" });
      }
      currentQ = qMatch[1].trim();
      continue;
    }
    // 回答行：A：xxx 或 A:xxx
    const aMatch = line.match(/^A[:：]\s*(.+)$/);
    if (aMatch && currentQ) {
      faqs.push({ question: currentQ, answer: aMatch[1].trim() });
      currentQ = "";
      continue;
    }
  }
  // 兜底：最后 Q 没有 A 的话，跳过（避免生成空 answer 的无效 FAQ）

  // 4. 过滤掉空 answer，最多返回 10 条（schema.org 建议 FAQ 条目适中）
  return faqs.filter((f) => f.answer.length > 0).slice(0, 10);
}

/** FAQPage 结构化数据（schema.org FAQPage） */
export function faqPageJsonLd(faqs: FaqItem[]) {
  if (!faqs.length) return null;
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: faq.answer,
      },
    })),
  };
}
