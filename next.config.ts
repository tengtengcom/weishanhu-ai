import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // better-sqlite3 是原生模块，交给 Node 直接 require，不参与打包
  serverExternalPackages: ["better-sqlite3"],
  // 让部署产物包含向量索引文件（运行时按路径读取，静态分析追踪不到）
  outputFileTracingIncludes: {
    "/api/chat": ["./data/vector-index.sqlite"],
  },
  turbopack: {
    root: path.resolve(process.cwd()),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
