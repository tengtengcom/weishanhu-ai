/**
 * 客户端埋点薄封装
 *
 * 前端组件只需要调 track("post_view", { postSlug: "xxx" })，
 * 真正转发到 GA4 / Plausible / 本地日志全部由 /api/track 服务端路由负责。
 * 好处：
 *   - 不引 analytics 库（整个项目 package.json 没有重型依赖）
 *   - 不被 ad-blocker 拦截（POST 到自家 /api 路由）
 *   - best-effort：失败静默，不阻塞主流程
 *   - keepalive=true 保证页面卸载时最后一跳也能发出去
 */

export interface TrackOpts {
  postSlug?: string;
  extra?: Record<string, string | number | boolean | null | undefined>;
}

/**
 * 上报事件。失败永远静默，调用方不需要 catch。
 *
 * @example
 *   track("cta_click", { postSlug: post.slug, extra: { label: "ctrip_ticket" } });
 */
export function track(event: string, opts?: TrackOpts): void {
  // best-effort：fire-and-forget，不 await
  // eslint-disable-next-line @typescript-eslint/no-floating-promises
  fetch("/api/track", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ event, ...(opts || {}) }),
    cache: "no-store",
    // 页面切换 / 关闭标签页时也要发出去
    keepalive: true,
  }).catch(() => {
    // 埋点失败不影响主流程
  });
}
