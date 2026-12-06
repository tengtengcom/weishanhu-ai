import type { Metadata } from "next";
import PostsExplorer from "@/components/posts/PostsExplorer";
import { getAllPostMeta } from "@/lib/posts/loader";

export const metadata: Metadata = {
  title: "微山湖攻略大全",
  description:
    "30 篇微山湖实用攻略：荷花观赏、微山岛红色旅游、大运河、亲子情侣线路、美食住宿、交通码头、避坑省钱，按受众、预算、时长筛选。",
  alternates: { canonical: "/posts" },
};

export default function PostsPage() {
  const posts = getAllPostMeta();

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="max-w-3xl">
        <h1 className="text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">
          微山湖攻略大全
        </h1>
        <p className="mt-3 text-gray-600">
          共 {posts.length} 篇真实攻略，按受众、预算、时长筛选，快速找到适合你的那条线路。
        </p>
      </div>
      <PostsExplorer posts={posts} />
    </div>
  );
}
