"use client";

import Link from "next/link";
import type { PostMeta } from "@/types/post";

export default function PostCard({ post }: { post: PostMeta }) {
  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm transition-all hover:-translate-y-1 hover:border-teal-200 hover:shadow-md">
      <Link
        href={`/post/${post.slug}`}
        className="relative block aspect-[16/9] overflow-hidden bg-gradient-to-br from-teal-100 via-cyan-50 to-emerald-100"
      >
        {post.coverImage ? (
          // 封面缺失时自动隐藏，露出渐变底色，避免破图
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={post.coverImage}
            alt={post.title}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            onError={(event) => {
              event.currentTarget.style.display = "none";
            }}
          />
        ) : null}
        <span className="absolute left-3 top-3 rounded-full bg-white/85 px-2.5 py-1 text-xs font-medium text-teal-700 backdrop-blur">
          {post.duration}
        </span>
        <span className="absolute right-3 top-3 rounded-full bg-teal-600/90 px-2.5 py-1 text-xs font-medium text-white">
          预算 {post.budget}
        </span>
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <Link href={`/post/${post.slug}`}>
          <h3 className="line-clamp-2 text-base font-semibold text-gray-900 transition-colors group-hover:text-teal-600">
            {post.title}
          </h3>
        </Link>
        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-gray-500">
          {post.description}
        </p>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {post.tags.slice(0, 3).map((tag) => (
            <span
              key={tag}
              className="rounded-md bg-teal-50 px-2 py-0.5 text-xs text-teal-700"
            >
              {tag}
            </span>
          ))}
        </div>

        <div className="mt-auto flex items-center justify-between pt-4 text-xs text-gray-400">
          <span>{post.publishDate}</span>
          <span>{post.readingTime} 分钟阅读</span>
        </div>

        <a
          href={post.cta.url}
          target="_blank"
          rel="nofollow sponsored noopener noreferrer"
          className="mt-4 inline-flex h-9 items-center justify-center rounded-lg bg-teal-600 text-sm font-medium text-white transition-colors hover:bg-teal-700"
        >
          {post.cta.text}
        </a>
      </div>
    </article>
  );
}
