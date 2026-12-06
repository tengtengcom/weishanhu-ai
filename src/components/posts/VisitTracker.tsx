"use client";

import { useEffect } from "react";
import { recordVisitedPost } from "@/lib/user/profile";
import { track } from "@/lib/analytics";

/** 记录用户浏览过的攻略（写入 localStorage 档案 + 上报 post_view 事件） */
export default function VisitTracker({ slug }: { slug: string }) {
  useEffect(() => {
    recordVisitedPost(slug);
    track("post_view", { postSlug: slug });
  }, [slug]);

  return null;
}
