import { NextResponse } from "next/server";

/**
 * 客户端 → 服务端的事件上报接口
 *
 * 为什么走服务端？
 *   - GA4 Measurement Protocol v2 从服务端上报，不需要 gtag cookie，也不被 ad-blocker 拦截
 *   - Plausible 的 /api/event 可以完全由服务端触发，绕过浏览器限制
 *   - 前端只关心"我要上报什么事件"，GA_MEASUREMENT_ID / PLAUSIBLE_DOMAIN 都在服务端配置
 *
 * 支持的事件（白名单 + 可扩展 extra）：
 *   - post_view          进入详情页
 *   - chat_session_start 进入 AI 助手 / 发第一条消息
 *   - cta_click          点击 CPS 联盟按钮
 *   - outbound_click     通用外链点击
 *   - search_submit      列表页搜索
 *
 * 请求体示例：
 *   { "event": "cta_click", "postSlug": "weishan-dao-2day", "extra": { "label": "ctrip_ticket" } }
 */

const ALLOWED_EVENTS = new Set([
  "post_view",
  "chat_session_start",
  "cta_click",
  "outbound_click",
  "search_submit",
]);

const MAX_BODY_SIZE = 2560; // 2.5KB — 足够了

// 注意：Next 16 + cacheComponents: true 时不能设任何 segment config（runtime / dynamic）
// Route Handler 天然是动态的，不需要额外声明

interface TrackRequestBody {
  event: string;
  postSlug?: string;
  extra?: Record<string, string | number | boolean | null | undefined>;
  // 可选的 GA4 client_id（从 gtag cookie 或 localStorage 来），没有就用服务端生成的 sessionId
  clientId?: string;
}

/** 基础校验 */
function validateBody(body: unknown): { ok: true; data: TrackRequestBody } | { ok: false; msg: string } {
  if (!body || typeof body !== "object") return { ok: false, msg: "invalid body" };
  const b = body as Record<string, unknown>;
  if (typeof b.event !== "string" || b.event.length === 0 || b.event.length > 64) {
    return { ok: false, msg: "event required (string, <=64)" };
  }
  if (!ALLOWED_EVENTS.has(b.event)) {
    return { ok: false, msg: `event not allowed: ${b.event}` };
  }
  if (b.postSlug !== undefined && typeof b.postSlug !== "string") {
    return { ok: false, msg: "postSlug must be string" };
  }
  if (b.extra !== undefined && (typeof b.extra !== "object" || b.extra === null)) {
    return { ok: false, msg: "extra must be object" };
  }
  return { ok: true, data: b as unknown as TrackRequestBody };
}

/* ===================== GA4 Measurement Protocol v2 ===================== */

/** GA4 服务端上报 —— 配置了 MEASUREMENT_ID 才会真正发请求 */
async function reportToGA4(payload: TrackRequestBody, clientIp?: string, userAgent?: string) {
  const measurementId = process.env.GA_MEASUREMENT_ID?.trim();
  const apiSecret = process.env.GA_API_SECRET?.trim(); // 可选，GA4 后台创建的 Measurement Protocol secret
  if (!measurementId) return; // 没配置就跳过，不报错
  // apiSecret 可以空着，GA4 v2 MP 允许

  const cid =
    payload.clientId ||
    // 用服务端 IP+UA 生成一个稳定但不敏感的 clientId（hash 到 0.1.2.3 段）
    `${(clientIp || "0.0.0.0").split(".").slice(0, 3).join(".")}.${
      userAgent ? userAgent.length : 0
    }`;

  const events: Array<{ name: string; params?: Record<string, unknown> }> = [
    {
      name: payload.event,
      params: {
        post_slug: payload.postSlug,
        ...(payload.extra || {}),
        // GA4 要求每个 event params 不能超过 25 个；我们这里最多几个，不会超
      },
    },
  ];

  try {
    await fetch(
      `https://www.google-analytics.com/mp/collect?measurement_id=${measurementId}${
        apiSecret ? `&api_secret=${apiSecret}` : ""
      }`,
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          client_id: cid,
          user_properties: {},
          events,
        }),
        // Measurement Protocol 不需要响应体，用 no-store 缓存控制
        cache: "no-store",
        // 超时给 5 秒，别让用户请求被 GA4 拖死
        signal: AbortSignal.timeout?.(5000) ?? undefined,
      },
    );
  } catch {
    // GA4 上报失败 — 忽略。这是 best-effort 行为，不能影响主流程
  }
}

/* ===================== Plausible Event API ===================== */

/**
 * Plausible 服务端上报
 * 支持两种模式，和 layout.tsx 的前端脚本保持一致：
 *   1. 有 PLAUSIBLE_SCRIPT_ID  → 从专属脚本解析出 domain（需要从 Plausible Dashboard 看 site domain 填到 PLAUSIBLE_DOMAIN）
 *   2. 只有 PLAUSIBLE_DOMAIN   → 直接用
 * 注意：Plausible /api/event 服务端上报**必须传正确的 domain**，script id 本身不参与请求
 */
async function reportToPlausible(payload: TrackRequestBody, requestHost?: string) {
  // 两种 env 模式哪个配了都能工作 —— 但 domain 是 Plausible /api/event 必填的
  const domain =
    process.env.PLAUSIBLE_DOMAIN?.trim() ||
    // 如果只配了 script id，也尝试用 request host 兜底（本地开发时 URL 会显示 localhost:3000）
    requestHost ||
    undefined;
  if (!domain) return;

  const origin = requestHost ? `https://${requestHost}` : "http://localhost:3000";

  try {
    await fetch("https://plausible.io/api/event", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        name: payload.event,
        url: `${origin}${payload.postSlug ? `/post/${payload.postSlug}` : ""}`,
        domain,
        props: {
          post_slug: payload.postSlug,
          ...(payload.extra || {}),
        },
      }),
      cache: "no-store",
      signal: AbortSignal.timeout?.(5000) ?? undefined,
    });
  } catch {
    // Plausible 上报失败 — 忽略
  }
}

/* ===================== Route Handler ===================== */

export async function POST(req: Request) {
  // 1. Body 大小限制（防止恶意大包）
  const contentLength = parseInt(req.headers.get("content-length") || "0", 10);
  if (contentLength > MAX_BODY_SIZE) {
    return NextResponse.json({ ok: false, error: "body too large" }, { status: 413 });
  }

  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "invalid json" }, { status: 400 });
  }

  const validated = validateBody(raw);
  if (!validated.ok) {
    return NextResponse.json({ ok: false, error: validated.msg }, { status: 400 });
  }

  // 2. 提取客户端上下文（从 Forwarded 或 headers）
  const clientIp =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    undefined;
  const userAgent = req.headers.get("user-agent") || undefined;
  const host = req.headers.get("host") || undefined;

  // 3. 异步转发到两个分析系统（不 await，让用户请求尽快返回 200）
  // 用 Promise.allSettled 兜住任何异常，确保返回值不被 GA4/Plausible 失败影响
  Promise.allSettled([
    reportToGA4(validated.data, clientIp, userAgent),
    reportToPlausible(validated.data, host),
  ]);

  return NextResponse.json({ ok: true });
}

/** GET 友好：浏览器直接访问 /api/track 返回 405，避免误触 */
export async function GET() {
  return NextResponse.json({ ok: false, error: "use POST" }, { status: 405 });
}
