/**
 * CPS 联盟链接占位配置
 *
 * 上线前请把 example.com 替换为真实的联盟链接：
 *  1. 携程联盟：https://union.ctrip.com — 申请后拿到带跟踪参数的落地页
 *  2. 美团联盟：https://union.meituan.com — 美团景点/酒店/美食
 *  3. 抖音来客：可选，如果做抖音引流
 *
 * 结构说明：
 *   每个 CTA 有一个 category key，详情页 frontmatter 里的 cta.url 可以直接替换成
 *   cps.getCpsLink("ctrip_weishan_ticket") 这种调用，也可以先硬编码，等换联盟链接
 *   时只改这一个文件。
 */

export type CpsCategory =
  | "ctrip_weishan_ticket"
  | "ctrip_weishan_dao_package"
  | "meituan_fisherman_house"
  | "ctrip_boat_ticket"
  | "meituan_hotel_weishan";

/** 占位链接 —— 上线前逐个替换 */
export const CPS_LINKS: Record<CpsCategory, string> = {
  ctrip_weishan_ticket:
    "https://example.com/ctrip-union?post=weishan-ticket&clickid=REPLACE_ME",
  ctrip_weishan_dao_package:
    "https://example.com/ctrip-union?post=weishan-dao-package&clickid=REPLACE_ME",
  ctrip_boat_ticket:
    "https://example.com/ctrip-union?post=boat-ticket&clickid=REPLACE_ME",
  meituan_fisherman_house:
    "https://example.com/meituan-union?post=fisherman-house&clickid=REPLACE_ME",
  meituan_hotel_weishan:
    "https://example.com/meituan-union?post=weishan-hotel&clickid=REPLACE_ME",
};

/**
 * 按 category key 获取 CPS 链接。
 * 带 fallback：如果传入 key 不在白名单里，返回原文（容错）。
 */
export function getCpsLink(category: string, fallback?: string): string {
  if (category in CPS_LINKS) return CPS_LINKS[category as CpsCategory];
  return fallback ?? "#";
}

/**
 * 从完整 CTA URL 里判断它是不是一个已填好的 CPS 联盟链接。
 * （上线后用于在详情页 UI 上加标识，比如"联盟链接"标签）
 */
export function isCpsLink(url: string): boolean {
  return Object.values(CPS_LINKS).some((v) => url.startsWith(v.split("?")[0]));
}
