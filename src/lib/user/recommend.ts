import type { PostMeta } from "../../types/post";
import type { ProfileForPrompt } from "../../types/user";

export interface Recommendation {
  post: PostMeta;
  score: number;
  reasons: string[];
}

/** 兴趣 → 匹配关键词（对 tags + 标题做包含匹配） */
const INTEREST_KEYWORDS: Record<string, string[]> = {
  荷花: ["荷花", "荷香", "赏荷", "季节"],
  摄影: ["摄影", "机位", "风光", "日落", "出片"],
  红色旅游: ["红色旅游", "铁道", "纪念园", "历史"],
  大运河: ["大运河", "运河", "观光船"],
  美食: ["美食", "全鱼宴", "大闸蟹", "荷香饭", "渔家菜", "湖鲜"],
  亲子: ["亲子", "一日游"],
  露营: ["露营", "户外"],
  住宿: ["住宿", "渔家", "湖景房"],
  交通: ["交通", "自驾", "码头", "轮渡", "停车"],
  省钱: ["省钱", "预算"],
  避坑: ["避坑", "安全"],
};

const BUDGET_ORDER = ["低", "中", "高"];

function budgetScore(postBudget: string, profileBudget?: string): number {
  if (!profileBudget) return 0;
  if (postBudget === profileBudget) return 1;
  const postIndex = BUDGET_ORDER.indexOf(postBudget);
  const profileIndex = BUDGET_ORDER.indexOf(profileBudget);
  if (postIndex < 0 || profileIndex < 0) return 0;
  return Math.abs(postIndex - profileIndex) === 1 ? 0.5 : 0;
}

function interestMatches(
  post: PostMeta,
  interests: string[],
): { matched: string[]; score: number } {
  if (interests.length === 0) return { matched: [], score: 0 };

  const haystack = [post.title, ...post.tags].join(" ");
  const matched: string[] = [];
  let total = 0;

  for (const interest of interests) {
    if (post.tags.includes(interest)) {
      matched.push(interest);
      total += 1;
      continue;
    }
    const keywords = INTEREST_KEYWORDS[interest] ?? [interest];
    if (keywords.some((keyword) => haystack.includes(keyword))) {
      matched.push(interest);
      total += 0.6;
    }
  }

  return { matched, score: Math.min(1, total / interests.length) };
}

/**
 * 推荐排序：受众匹配 40% + 预算匹配 30% + 兴趣交集 30%。
 * 没有档案或档案没有有效信号时，回退为按发布时间倒序。
 */
export function recommendPosts(
  posts: PostMeta[],
  profile: ProfileForPrompt | null | undefined,
  limit = 3,
): Recommendation[] {
  const hasSignal = Boolean(
    profile &&
      ((profile.audience?.length ?? 0) > 0 ||
        profile.budget ||
        profile.duration ||
        (profile.interests?.length ?? 0) > 0),
  );

  if (!hasSignal) {
    return [...posts]
      .sort((a, b) => b.publishDate.localeCompare(a.publishDate))
      .slice(0, limit)
      .map((post) => ({ post, score: 0, reasons: ["近期更新"] }));
  }

  const scored = posts.map((post) => {
    const matchedAudience = (profile?.audience ?? []).filter((item) =>
      post.audience.includes(item),
    );
    const audienceScore = matchedAudience.length > 0 ? 1 : 0;
    const budget = budgetScore(post.budget, profile?.budget);
    const interest = interestMatches(post, profile?.interests ?? []);
    const interestScore = interest.score;

    const score = audienceScore * 0.4 + budget * 0.3 + interestScore * 0.3;

    const reasons: string[] = [];
    if (matchedAudience.length > 0) reasons.push(`适合${matchedAudience[0]}出行`);
    if (interest.matched.length > 0) reasons.push(`你关注${interest.matched[0]}`);
    if (budget === 1) reasons.push(`预算${profile?.budget}档匹配`);
    else if (budget === 0.5) reasons.push("预算档位接近");
    if (profile?.duration && post.duration === profile.duration) {
      reasons.push(`时长${post.duration}合适`);
    }
    if (reasons.length === 0) reasons.push("综合推荐");

    return { post, score, reasons: reasons.slice(0, 2) };
  });

  return scored
    .filter((item) => item.score > 0)
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return b.post.publishDate.localeCompare(a.post.publishDate);
    })
    .slice(0, limit);
}
