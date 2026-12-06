"use client";

import { useEffect } from "react";
import { recordVisitedPost } from "@/lib/user/profile";

/** 记录用户浏览过的攻略（写入 localStorage 档案） */
export default function VisitTracker({ slug }: { slug: string }) {
  useEffect(() => {
    recordVisitedPost(slug);
  }, [slug]);

  return null;
}
