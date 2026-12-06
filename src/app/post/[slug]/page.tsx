import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeSlug from "rehype-slug";
import PostCard from "@/components/posts/PostCard";
import PostCTA from "@/components/posts/PostCTA";
import VisitTracker from "@/components/posts/VisitTracker";
import { getAllSlugs, getPostBySlug, getRelatedPosts } from "@/lib/posts/loader";
import {
  articleJsonLd,
  touristDestinationJsonLd,
  extractFaqsFromMarkdown,
  faqPageJsonLd,
} from "@/lib/seo/jsonld";

interface PostPageProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return getAllSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PostPageProps): Promise<Metadata> {
  const { slug } = await params;
  const post = getPostBySlug(slug);
  if (!post) return { title: "文章不存在" };

  return {
    title: post.title,
    description: post.description,
    keywords: post.tags,
    alternates: { canonical: `/post/${post.slug}` },
    openGraph: {
      type: "article",
      title: post.title,
      description: post.description,
      publishedTime: post.publishDate,
      images: post.coverImage ? [post.coverImage] : undefined,
    },
  };
}

export default async function PostDetailPage({ params }: PostPageProps) {
  const { slug } = await params;
  const post = getPostBySlug(slug);
  if (!post) notFound();

  const related = getRelatedPosts(post.slug);
  const faqs = extractFaqsFromMarkdown(post.body);
  const faqLd = faqPageJsonLd(faqs);

  return (
    <article className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      {/* Article JSON-LD —— 单篇攻略的文章元信息 */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd(post)) }}
      />
      {/* TouristDestination JSON-LD —— 微山湖作为目的地的声明（每篇文章都带） */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(touristDestinationJsonLd()) }}
      />
      {/* FAQPage JSON-LD —— 仅当文章存在「常见问题」段落时才注入 */}
      {faqLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }}
        />
      )}
      <VisitTracker slug={post.slug} />

      <nav className="text-sm text-gray-400">
        <Link href="/posts" className="hover:text-teal-600">
          攻略
        </Link>
        <span className="mx-2">/</span>
        <span className="text-gray-500">{post.tags[0] ?? "微山湖"}</span>
      </nav>

      <header className="mt-4">
        <h1 className="text-2xl font-bold leading-snug tracking-tight text-gray-900 sm:text-3xl">
          {post.title}
        </h1>
        <p className="mt-3 text-gray-600">{post.description}</p>
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-gray-400">
          <time dateTime={post.publishDate}>{post.publishDate}</time>
          <span>{post.readingTime} 分钟阅读</span>
          <span>预算 {post.budget}</span>
          <span>{post.duration}</span>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {post.audience.map((item) => (
            <span key={item} className="rounded-full bg-teal-50 px-2.5 py-1 text-xs text-teal-700">
              适合{item}
            </span>
          ))}
          {post.tags.map((tag) => (
            <span key={tag} className="rounded-full bg-gray-100 px-2.5 py-1 text-xs text-gray-600">
              {tag}
            </span>
          ))}
        </div>
      </header>

      <div className="prose-wl mt-8">
        <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeSlug]}>
          {post.body}
        </ReactMarkdown>
      </div>

      <div className="mt-12 rounded-2xl bg-gradient-to-br from-teal-50 to-cyan-50 p-6 text-center">
        <p className="text-lg font-semibold text-gray-900">想去微山湖？先把门票订好</p>
        <p className="mt-1 text-sm text-gray-600">官方渠道购票，避免现场排队和高价票</p>
        <PostCTA postSlug={post.slug} url={post.cta.url} text={post.cta.text} />
      </div>

      {related.length > 0 ? (
        <section className="mt-14">
          <h2 className="text-xl font-semibold text-gray-900">相关攻略</h2>
          <div className="mt-5 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((item) => (
              <PostCard key={item.slug} post={item} />
            ))}
          </div>
        </section>
      ) : null}
    </article>
  );
}
