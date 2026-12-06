import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { parseFrontmatter } from "./frontmatter";
import type { Post, PostMeta } from "../../types/post";

const POSTS_DIR = path.join(process.cwd(), "content", "posts");

/** 生产构建缓存；开发模式每次读取，方便改 Markdown 后立即生效 */
const shouldCache = process.env.NODE_ENV === "production";
let cache: Post[] | null = null;

function estimateReadingTime(body: string): number {
  const chars = body.replace(/\s+/g, "").length;
  return Math.max(1, Math.round(chars / 400));
}

function loadAllPosts(): Post[] {
  if (shouldCache && cache) return cache;

  if (!fs.existsSync(POSTS_DIR)) {
    cache = [];
    return cache;
  }

  const fileNames = fs
    .readdirSync(POSTS_DIR)
    .filter((name) => name.endsWith(".md"))
    .sort();

  const posts: Post[] = fileNames.map((fileName) => {
    const raw = fs.readFileSync(path.join(POSTS_DIR, fileName), "utf8");
    const { data, content } = matter(raw);
    const meta = parseFrontmatter(data as Record<string, unknown>, fileName);
    const body = content.trim();
    return {
      ...meta,
      readingTime: data.readingTime ? meta.readingTime : estimateReadingTime(body),
      body,
    };
  });

  posts.sort((a, b) => {
    if (a.publishDate === b.publishDate) return a.slug.localeCompare(b.slug);
    return b.publishDate.localeCompare(a.publishDate);
  });

  if (shouldCache) cache = posts;
  return posts;
}

/** 获取全部文章（按发布时间倒序） */
export function getAllPosts(): Post[] {
  return loadAllPosts();
}

/** 获取列表页用的精简文章（去掉正文，减小序列化体积） */
export function getAllPostMeta(): PostMeta[] {
  return loadAllPosts().map(({ body: _body, ...meta }) => meta);
}

/** 按 slug 获取单篇文章 */
export function getPostBySlug(slug: string): Post | undefined {
  return loadAllPosts().find((post) => post.slug === slug);
}

/** 获取全部 slug（供 generateStaticParams 使用） */
export function getAllSlugs(): string[] {
  return loadAllPosts().map((post) => post.slug);
}

/** 按标签交集推荐相关文章 */
export function getRelatedPosts(slug: string, limit = 3): PostMeta[] {
  const posts = loadAllPosts();
  const current = posts.find((post) => post.slug === slug);
  if (!current) return [];

  const currentTags = new Set(current.tags);
  return posts
    .filter((post) => post.slug !== slug)
    .map((post) => {
      const overlap = post.tags.filter((tag) => currentTags.has(tag)).length;
      return { post, overlap };
    })
    .filter((item) => item.overlap > 0)
    .sort((a, b) => {
      if (b.overlap !== a.overlap) return b.overlap - a.overlap;
      return b.post.publishDate.localeCompare(a.post.publishDate);
    })
    .slice(0, limit)
    .map(({ post: { body: _body, ...meta } }) => meta);
}
