"use client";

import { track } from "@/lib/analytics";

interface Props {
  postSlug: string;
  url: string;
  text: string;
}

/**
 * CTA 按钮客户端包装器：
 *   - 点击时上报 cta_click 事件（服务端转发 GA4 + Plausible）
 *   - 保留原有 rel / target 联盟链接属性
 *   - 继续维持 best-effort：埋点失败不影响跳转
 */
export default function PostCTA({ postSlug, url, text }: Props) {
  function handleClick() {
    track("cta_click", {
      postSlug,
      extra: { label: text },
    });
  }

  return (
    <a
      href={url}
      target="_blank"
      rel="nofollow sponsored noopener noreferrer"
      onClick={handleClick}
      className="mt-4 inline-flex h-11 items-center justify-center rounded-full bg-teal-600 px-6 text-sm font-medium text-white transition-colors hover:bg-teal-700"
    >
      {text}
    </a>
  );
}
