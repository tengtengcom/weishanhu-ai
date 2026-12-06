import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

/**
 * METADATA_BASE 是全站 metadataBase 和 sitemap/robots 的根地址。
 * 生产环境部署到 Vercel 后在 .env.local 里设 METADATA_BASE=https://your-app.vercel.app
 * 开发阶段 fallback 到 http://localhost:3000 避免 Next 构建警告。
 */
const SITE_URL =
  process.env.METADATA_BASE?.trim().replace(/\/$/, "") || "http://localhost:3000";

const SITE_NAME = "微山湖 AI 智能攻略";
const SITE_DESC =
  "微山湖 AI 智能攻略站 —— 30 篇真实攻略 + AI 助手，帮你规划荷花观赏、微山岛红色旅游、大运河、亲子情侣线路、美食住宿、交通码头与预算方案。";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: SITE_NAME,
    template: `%s · ${SITE_NAME}`,
  },
  description: SITE_DESC,
  keywords: ["微山湖", "微山湖攻略", "微山湖旅游", "微山岛", "微山湖 AI", "微山湖行程", "微山湖荷花"],
  alternates: {
    canonical: "/",
    types: {
      "application/xml": "/sitemap.xml",
    },
  },
  openGraph: {
    type: "website",
    locale: "zh_CN",
    url: SITE_URL,
    siteName: SITE_NAME,
    title: SITE_NAME,
    description: SITE_DESC,
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_NAME,
    description: SITE_DESC,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

/** WebSite + Organization JSON-LD，全站范围声明 */
const siteJsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      name: SITE_NAME,
      url: SITE_URL,
      description: SITE_DESC,
      inLanguage: "zh-CN",
      potentialAction: {
        "@type": "SearchAction",
        target: `${SITE_URL}/posts?q={search_term_string}`,
        "query-input": "required name=search_term_string",
      },
    },
    {
      "@type": "Organization",
      name: SITE_NAME,
      url: SITE_URL,
      logo: {
        "@type": "ImageObject",
        url: `${SITE_URL}/favicon.ico`,
      },
    },
  ],
};

/** 条件注入 GA4 gtag 脚本；未配置 measurementId 时不注入任何内容 */
function GoogleAnalyticsScript() {
  const id = process.env.GA_MEASUREMENT_ID?.trim();
  if (!id) return null;
  return (
    <>
      <script async src={`https://www.googletagmanager.com/gtag/js?id=${id}`} />
      <script
        dangerouslySetInnerHTML={{
          __html: `
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', '${id}', { send_page_view: true });
          `,
        }}
      />
    </>
  );
}

/**
 * 条件注入 Plausible 脚本
 * 支持两种模式（优先级从上到下，哪个配了用哪个）：
 *   1. 专属脚本模式：PLAUSIBLE_SCRIPT_ID=pa-xxxxxx  → 精确匹配你 Plausible 后台给的 id
 *   2. 标准 domain 模式：PLAUSIBLE_DOMAIN=your-site.vercel.app  → 通用 script.js
 * 两个都没配时不注入任何内容（零侵入，本地开发也不报错）
 */
function PlausibleScript() {
  // 优先：专属脚本 id（Plausible 新站点默认给的 pa-xxx 形式）
  const scriptId = process.env.PLAUSIBLE_SCRIPT_ID?.trim();
  if (scriptId) {
    return <script defer src={`https://plausible.io/js/${scriptId}.js`} />;
  }
  // 次选：标准 domain 模式
  const domain = process.env.PLAUSIBLE_DOMAIN?.trim();
  if (domain) {
    return (
      <script
        defer
        data-domain={domain}
        src="https://plausible.io/js/script.js"
      />
    );
  }
  return null;
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN" className={`${geistSans.variable} ${geistMono.variable}`}>
      <head>
        <GoogleAnalyticsScript />
        <PlausibleScript />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(siteJsonLd) }}
        />
      </head>
      <body className="min-h-screen flex flex-col bg-white text-gray-900 antialiased">
        <Header />
        <main className="flex-1">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
