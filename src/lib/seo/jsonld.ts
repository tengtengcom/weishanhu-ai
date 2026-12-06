import type { Post } from "../../types/post";

/** 站点根地址（Stage 5 可改为从环境变量读取） */
export const SITE_URL = "https://weishanhu-ai.vercel.app";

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
