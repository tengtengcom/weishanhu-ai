"use client";

import { useCallback, useEffect, useState } from "react";
import type { UserProfile, ProfileForPrompt } from "@/types/user";
import type { Message } from "@/types/message";

const STORAGE_KEY = "weishanhu-ai:profile:v1";
const MAX_CHAT_MESSAGES = 40; // 约 20 轮
const MAX_VISITED_POSTS = 10;

export function createEmptyProfile(): UserProfile {
  const now = new Date().toISOString();
  return {
    sessionId:
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `s-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`,
    interests: [],
    visitedPosts: [],
    chatHistory: [],
    createdAt: now,
    updatedAt: now,
  };
}

function unique(values: string[]): string[] {
  return Array.from(new Set(values.filter((value) => value.trim().length > 0)));
}

/** 合并档案：数组取并集，标量字段不覆盖已有值 */
export function mergeProfile(profile: UserProfile, patch: Partial<UserProfile>): UserProfile {
  return {
    ...profile,
    audience:
      patch.audience && patch.audience.length > 0
        ? unique([...(profile.audience ?? []), ...patch.audience])
        : profile.audience,
    budget: profile.budget ?? patch.budget,
    duration: profile.duration ?? patch.duration,
    interests: unique([...profile.interests, ...(patch.interests ?? [])]),
    visitedPosts: patch.visitedPosts
      ? unique([...patch.visitedPosts, ...profile.visitedPosts]).slice(0, MAX_VISITED_POSTS)
      : profile.visitedPosts,
    chatHistory: patch.chatHistory ? patch.chatHistory : profile.chatHistory,
    updatedAt: new Date().toISOString(),
  };
}

/* ---------------- 非 hook 的 localStorage 读写（供任意组件使用） ---------------- */

export function readProfile(): UserProfile | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as UserProfile;
    if (!parsed?.sessionId) return null;
    return {
      ...parsed,
      interests: parsed.interests ?? [],
      visitedPosts: parsed.visitedPosts ?? [],
      chatHistory: parsed.chatHistory ?? [],
    };
  } catch {
    return null;
  }
}

export function saveProfile(profile: UserProfile): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // localStorage 满或被禁用时忽略
  }
}

export function clearProfileStorage(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // 忽略
  }
}

/** 记录浏览过的文章（详情页调用） */
export function recordVisitedPost(slug: string): void {
  const existing = readProfile() ?? createEmptyProfile();
  const next = mergeProfile(existing, { visitedPosts: [slug] });
  saveProfile(next);
}

export function toPromptProfile(profile: UserProfile | null): ProfileForPrompt | undefined {
  if (!profile) return undefined;
  return {
    audience: profile.audience,
    budget: profile.budget,
    duration: profile.duration,
    interests: profile.interests,
    visitedPosts: profile.visitedPosts,
  };
}

/* ---------------- React hook ---------------- */

export function useUserProfile() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const existing = readProfile();
    if (existing) {
      setProfile(existing);
    } else {
      const fresh = createEmptyProfile();
      saveProfile(fresh);
      setProfile(fresh);
    }
    setReady(true);
  }, []);

  const apply = useCallback((updater: (current: UserProfile) => UserProfile) => {
    setProfile((current) => {
      const base = current ?? createEmptyProfile();
      const next = updater(base);
      saveProfile(next);
      return next;
    });
  }, []);

  const updateProfile = useCallback(
    (patch: Partial<UserProfile>) => {
      apply((current) => mergeProfile(current, patch));
    },
    [apply],
  );

  const addChatMessage = useCallback(
    (message: Message) => {
      apply((current) =>
        mergeProfile(current, {
          chatHistory: [...current.chatHistory, message].slice(-MAX_CHAT_MESSAGES),
        }),
      );
    },
    [apply],
  );

  const clearChatHistory = useCallback(() => {
    apply((current) => ({ ...current, chatHistory: [], updatedAt: new Date().toISOString() }));
  }, [apply]);

  const clearProfile = useCallback(() => {
    const fresh = createEmptyProfile();
    saveProfile(fresh);
    setProfile(fresh);
  }, []);

  return {
    profile,
    ready,
    updateProfile,
    addChatMessage,
    clearChatHistory,
    clearProfile,
  };
}
