import Link from "next/link";
import HomeRecommendations from "@/components/home/HomeRecommendations";
import { getAllPostMeta } from "@/lib/posts/loader";

const features = [
  {
    href: "/posts",
    title: "攻略浏览",
    desc: "30+ 篇真实微山湖攻略，涵盖亲子、情侣、摄影、红色旅游等主题",
    icon: "📖",
  },
  {
    href: "/chat",
    title: "AI 助手",
    desc: "自然语言提问，AI 基于攻略库给你带引用的精准回答",
    icon: "🤖",
  },
  {
    href: "#",
    title: "行程规划",
    desc: "根据你的预算、时长、同行人自动推荐最佳线路（即将上线）",
    icon: "🗺️",
  },
];

export default function Home() {
  const posts = getAllPostMeta();

  return (
    <div className="flex flex-col">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-teal-50 to-white">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28">
          <div className="text-center">
            <h1 className="text-4xl font-bold tracking-tight text-gray-900 sm:text-5xl md:text-6xl">
              <span className="bg-gradient-to-r from-teal-500 to-cyan-600 bg-clip-text text-transparent">
                微山湖
              </span>
              <span className="ml-2">· AI 智能攻略</span>
            </h1>
            <p className="mt-6 text-lg text-gray-600 sm:text-xl">
              用 AI 帮你规划完美行程 —— 攻略浏览、AI 助手、行程规划一站搞定
            </p>
            <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row sm:gap-4">
              <Link
                href="/posts"
                className="inline-flex h-12 w-full items-center justify-center rounded-full bg-teal-600 px-6 text-sm font-medium text-white shadow-sm transition-colors hover:bg-teal-700 sm:w-auto"
              >
                开始浏览攻略
              </Link>
              <Link
                href="/chat"
                className="inline-flex h-12 w-full items-center justify-center rounded-full border border-gray-300 bg-white px-6 text-sm font-medium text-gray-700 shadow-sm transition-colors hover:bg-gray-50 sm:w-auto"
              >
                试试 AI 助手
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 个性化推荐 */}
      <HomeRecommendations posts={posts} />

      {/* Feature Cards */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f) => (
            <Link
              key={f.title}
              href={f.href}
              className="group rounded-2xl border border-gray-200 bg-white p-6 shadow-sm transition-all hover:-translate-y-1 hover:border-teal-200 hover:shadow-md"
            >
              <div className="mb-3 text-3xl">{f.icon}</div>
              <h3 className="text-lg font-semibold text-gray-900 group-hover:text-teal-600">
                {f.title}
              </h3>
              <p className="mt-2 text-sm text-gray-600">{f.desc}</p>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
