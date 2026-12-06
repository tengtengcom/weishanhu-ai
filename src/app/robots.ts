import type { MetadataRoute } from "next";

const SITE_URL =
  process.env.METADATA_BASE?.trim().replace(/\/$/, "") || "http://localhost:3000";

/**
 * 自动生成 robots.txt：
 * - 对所有爬虫放行（微山湖攻略是公开内容，不做路径屏蔽）
 * - 指向 sitemap.xml，帮助 Google/Baidu 尽快索引导航
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
