"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import PostCard from "@/components/posts/PostCard";
import { clearProfileStorage, readProfile, toPromptProfile } from "@/lib/user/profile";
import { recommendPosts } from "@/lib/user/recommend";
import type { PostMeta } from "@/types/post";
import type { UserProfile } from "@/types/user";

export default function HomeRecommendations({ posts }: { posts: PostMeta[] }) {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setProfile(readProfile());
    setReady(true);
  }, []);

  const promptProfile = useMemo(() => toPromptProfile(profile), [profile]);
  const hasProfile = Boolean(
    promptProfile &&
      ((promptProfile.audience?.length ?? 0) > 0 ||
        promptProfile.budget ||
        promptProfile.duration ||
        (promptProfile.interests?.length ?? 0) > 0),
  );

  const items = useMemo(() => recommendPosts(posts, promptProfile, 3), [posts, promptProfile]);

  function handleClear() {
    clearProfileStorage();
    setProfile(null);
  }

  return (
    <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-gray-900">
            {hasProfile ? "为你推荐" : "热门攻略"}
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            {hasProfile
              ? "根据你的受众、预算和兴趣挑选，聊得越多越准"
              : "还没有偏好档案，先看看最近更新的攻略；去 AI 助手聊两句就能获得个性化推荐"}
          </p>
        </div>
        {hasProfile ? (
          <button
            type="button"
            onClick={handleClear}
            className="rounded-lg border border-gray-200 px-3 py-1.5 text-sm text-gray-500 transition-colors hover:bg-gray-50"
          >
            清除偏好档案
          </button>
        ) : (
          <Link
            href="/chat"
            className="rounded-lg bg-teal-600 px-3 py-1.5 text-sm font-medium text-white transition-colors hover:bg-teal-700"
          >
            去定制偏好
          </Link>
        )}
      </div>

      <div
        className={`mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 ${ready ? "" : "opacity-0"}`}
      >
        {items.map(({ post, reasons }) => (
          <div key={post.slug} className="flex flex-col">
            <PostCard post={post} />
            <p className="mt-2 px-1 text-xs text-gray-500">
              <span className="font-medium text-teal-600">为什么推荐：</span>
              {reasons.join(" · ")}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
