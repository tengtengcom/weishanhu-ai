import type { MetadataRoute } from "next";
import { getAllPostMeta } from "@/lib/posts/loader";

const SITE_URL =
  process.env.METADATA_BASE?.trim().replace(/\/$/, "") || "http://localhost:3000";

/**
 * 自动生成 sitemap.xml。
 * - 首页 priority 1.0，攻略列表 0.9，单篇文章 0.8，AI 助手 0.7
 * - lastModified 取每篇文章的 publishDate，列表/首页用最新文章发布时间兜底
 * - 开发阶段 fallback 到 http://localhost:3000，生产时由 METADATA_BASE 控制
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const posts = getAllPostMeta();
  const latestPostDate = posts[0]?.publishDate ?? new Date().toISOString();
  const latest = new Date(latestPostDate);

  const routes: MetadataRoute.Sitemap = [
    {
      url: SITE_URL,
      lastModified: latest,
      changeFrequency: "daily",
      priority: 1.0,
    },
    {
      url: `${SITE_URL}/posts`,
      lastModified: latest,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${SITE_URL}/chat`,
      lastModified: latest,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    ...posts.map((post) => ({
      url: `${SITE_URL}/post/${post.slug}`,
      lastModified: new Date(post.publishDate),
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
  ];

  return routes;
}
