"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import PostCard from "./PostCard";
import type { PostMeta } from "@/types/post";

const PAGE_SIZE = 12;
const BUDGET_OPTIONS = ["低", "中", "高"];

function unique(values: string[]): string[] {
  return Array.from(new Set(values));
}

interface FilterGroupProps {
  label: string;
  options: string[];
  value: string;
  onChange: (value: string) => void;
}

function FilterGroup({ label, options, value, onChange }: FilterGroupProps) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-sm font-medium text-gray-500">{label}</span>
      <button
        type="button"
        onClick={() => onChange("")}
        className={`rounded-full px-3 py-1 text-sm transition-colors ${
          value === "" ? "bg-teal-600 text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"
        }`}
      >
        全部
      </button>
      {options.map((option) => (
        <button
          key={option}
          type="button"
          onClick={() => onChange(value === option ? "" : option)}
          className={`rounded-full px-3 py-1 text-sm transition-colors ${
            value === option
              ? "bg-teal-600 text-white"
              : "bg-gray-100 text-gray-600 hover:bg-gray-200"
          }`}
        >
          {option}
        </button>
      ))}
    </div>
  );
}

export default function PostsExplorer({ posts }: { posts: PostMeta[] }) {
  const [audience, setAudience] = useState("");
  const [budget, setBudget] = useState("");
  const [duration, setDuration] = useState("");
  const [page, setPage] = useState(1);
  const hydrated = useRef(false);

  const audienceOptions = useMemo(
    () => unique(posts.flatMap((post) => post.audience)),
    [posts],
  );
  const durationOptions = useMemo(
    () =>
      unique(posts.map((post) => post.duration)).sort(
        (a, b) => a.length - b.length || a.localeCompare(b),
      ),
    [posts],
  );

  // 首次挂载时从 URL query 读取筛选条件
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setAudience(params.get("audience") ?? "");
    setBudget(params.get("budget") ?? "");
    setDuration(params.get("duration") ?? "");
    const pageParam = Number(params.get("page"));
    setPage(Number.isFinite(pageParam) && pageParam > 0 ? Math.floor(pageParam) : 1);
    hydrated.current = true;
  }, []);

  // 筛选条件变化时同步回 URL（不触发路由跳转）
  useEffect(() => {
    if (!hydrated.current) return;
    const params = new URLSearchParams();
    if (audience) params.set("audience", audience);
    if (budget) params.set("budget", budget);
    if (duration) params.set("duration", duration);
    if (page > 1) params.set("page", String(page));
    const query = params.toString();
    window.history.replaceState(null, "", query ? `/posts?${query}` : "/posts");
  }, [audience, budget, duration, page]);

  const filtered = useMemo(
    () =>
      posts.filter((post) => {
        if (audience && !post.audience.includes(audience)) return false;
        if (budget && post.budget !== budget) return false;
        if (duration && post.duration !== duration) return false;
        return true;
      }),
    [posts, audience, budget, duration],
  );

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pagePosts = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  function updateFilter(setter: (value: string) => void) {
    return (value: string) => {
      setter(value);
      setPage(1);
    };
  }

  function reset() {
    setAudience("");
    setBudget("");
    setDuration("");
    setPage(1);
  }

  return (
    <div className="mt-8">
      <div className="space-y-3 rounded-2xl border border-gray-200 bg-white p-4 sm:p-5">
        <FilterGroup
          label="受众"
          options={audienceOptions}
          value={audience}
          onChange={updateFilter(setAudience)}
        />
        <FilterGroup
          label="预算"
          options={BUDGET_OPTIONS}
          value={budget}
          onChange={updateFilter(setBudget)}
        />
        <FilterGroup
          label="时长"
          options={durationOptions}
          value={duration}
          onChange={updateFilter(setDuration)}
        />
        <div className="flex items-center justify-between border-t border-gray-100 pt-3 text-sm text-gray-500">
          <span>
            共 <strong className="text-teal-600">{filtered.length}</strong> 篇攻略
          </span>
          <button
            type="button"
            onClick={reset}
            className="text-teal-600 hover:text-teal-700"
          >
            重置筛选
          </button>
        </div>
      </div>

      {pagePosts.length > 0 ? (
        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {pagePosts.map((post) => (
            <PostCard key={post.slug} post={post} />
          ))}
        </div>
      ) : (
        <p className="mt-16 text-center text-gray-500">没有符合条件的攻略，试试重置筛选。</p>
      )}

      {totalPages > 1 ? (
        <nav className="mt-10 flex items-center justify-center gap-2" aria-label="分页">
          <button
            type="button"
            onClick={() => setPage(Math.max(1, currentPage - 1))}
            disabled={currentPage === 1}
            className="rounded-lg border border-gray-200 px-3 py-1.5 text-sm text-gray-600 disabled:cursor-not-allowed disabled:opacity-40"
          >
            上一页
          </button>
          {Array.from({ length: totalPages }, (_, index) => index + 1).map((pageNumber) => (
            <button
              key={pageNumber}
              type="button"
              onClick={() => setPage(pageNumber)}
              className={`h-9 w-9 rounded-lg text-sm ${
                pageNumber === currentPage
                  ? "bg-teal-600 text-white"
                  : "border border-gray-200 text-gray-600 hover:bg-gray-50"
              }`}
            >
              {pageNumber}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setPage(Math.min(totalPages, currentPage + 1))}
            disabled={currentPage === totalPages}
            className="rounded-lg border border-gray-200 px-3 py-1.5 text-sm text-gray-600 disabled:cursor-not-allowed disabled:opacity-40"
          >
            下一页
          </button>
        </nav>
      ) : null}
    </div>
  );
}
