import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { getAllPosts } from "../src/lib/posts/loader";
import { chunkPost } from "../src/lib/rag/chunker";
import { embedTexts, EMBEDDING_MODEL, type EmbeddingProvider } from "../src/lib/rag/embedding";

const ROOT = process.cwd();
const DATA_DIR = path.join(ROOT, "data");
const DB_PATH = path.join(DATA_DIR, "vector-index.sqlite");

/** 轻量读取 .env.local / .env，避免为脚本额外引入 dotenv */
function loadEnvFile(fileName: string) {
  const filePath = path.join(ROOT, fileName);
  if (!fs.existsSync(filePath)) return;
  for (const line of fs.readFileSync(filePath, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq <= 0) continue;
    const key = trimmed.slice(0, eq).trim();
    const value = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, "");
    if (!(key in process.env)) process.env[key] = value;
  }
}

loadEnvFile(".env.local");
loadEnvFile(".env");

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}

async function main() {
  console.log("=== 微山湖攻略向量索引构建 ===");

  const posts = getAllPosts();
  if (posts.length === 0) {
    throw new Error("content/posts/ 下没有找到 Markdown 文章");
  }
  console.log(`[1/4] 加载文章：${posts.length} 篇`);

  const chunks = posts.flatMap((post) => chunkPost(post));
  const avgTokens =
    chunks.reduce((sum, chunk) => sum + chunk.tokenCount, 0) / Math.max(1, chunks.length);
  console.log(
    `[2/4] 分块完成：${chunks.length} 个 chunk（平均 ${avgTokens.toFixed(0)} token/chunk）`,
  );
  if (chunks.length < 300 || chunks.length > 500) {
    console.warn(`      ⚠ chunk 数量 ${chunks.length} 不在预期区间 300-500 内`);
  }

  const useApi = Boolean(process.env.SILICONFLOW_API_KEY?.trim());
  console.log(
    `[3/4] 生成向量：${useApi ? `SiliconFlow ${EMBEDDING_MODEL}` : "本地哈希向量（未配置 SILICONFLOW_API_KEY，降级）"}`,
  );

  let embedding;
  try {
    embedding = await embedTexts(
      chunks.map((chunk) => chunk.content),
      { provider: useApi ? "siliconflow" : "local-hash" },
    );
  } catch (error) {
    console.warn(`      ⚠ 远程 embedding 失败，降级为本地哈希向量：${(error as Error).message}`);
    embedding = await embedTexts(
      chunks.map((chunk) => chunk.content),
      { provider: "local-hash" },
    );
  }

  if (embedding.vectors.length !== chunks.length) {
    throw new Error(
      `向量数量(${embedding.vectors.length})与 chunk 数量(${chunks.length})不一致`,
    );
  }

  fs.mkdirSync(DATA_DIR, { recursive: true });
  if (fs.existsSync(DB_PATH)) fs.rmSync(DB_PATH);

  const db = new Database(DB_PATH);
  // 用默认回滚日志，保证 .sqlite 单文件可直接部署（WAL 会产生 -wal/-shm 附属文件）
  db.pragma("journal_mode = DELETE");
  db.exec(`
    CREATE TABLE chunks (
      chunk_id      TEXT PRIMARY KEY,
      post_slug     TEXT NOT NULL,
      section_title TEXT NOT NULL,
      content       TEXT NOT NULL,
      embedding     TEXT NOT NULL,
      dim           INTEGER NOT NULL,
      token_count   INTEGER NOT NULL,
      metadata      TEXT NOT NULL
    );
    CREATE INDEX idx_chunks_post ON chunks(post_slug);
    CREATE TABLE index_meta (
      key   TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);

  const insert = db.prepare(`
    INSERT INTO chunks (chunk_id, post_slug, section_title, content, embedding, dim, token_count, metadata)
    VALUES (@chunk_id, @post_slug, @section_title, @content, @embedding, @dim, @token_count, @metadata)
  `);
  const insertMeta = db.prepare("INSERT INTO index_meta (key, value) VALUES (?, ?)");

  const insertAll = db.transaction(() => {
    chunks.forEach((chunk, index) => {
      insert.run({
        chunk_id: chunk.chunkId,
        post_slug: chunk.postSlug,
        section_title: chunk.sectionTitle,
        content: chunk.content,
        embedding: JSON.stringify(embedding.vectors[index]),
        dim: embedding.dim,
        token_count: chunk.tokenCount,
        metadata: JSON.stringify({ ...chunk.metadata, anchor: chunk.anchor }),
      });
    });
    insertMeta.run("built_at", new Date().toISOString());
    insertMeta.run("provider", embedding.provider satisfies EmbeddingProvider);
    insertMeta.run("model", embedding.model);
    insertMeta.run("dim", String(embedding.dim));
    insertMeta.run("post_count", String(posts.length));
    insertMeta.run("chunk_count", String(chunks.length));
  });
  insertAll();

  const sectionCount = db
    .prepare("SELECT COUNT(DISTINCT post_slug || '|' || section_title) AS c FROM chunks")
    .get() as { c: number };
  db.close();

  // 同时输出纯 JSON 索引，runtime 优先读这个（Netlify Functions 里 better-sqlite3 原生模块无法加载）
  const jsonPath = path.join(DATA_DIR, "vector-index.json");
  const jsonPayload = {
    info: {
      provider: embedding.provider,
      model: embedding.model,
      dim: embedding.dim,
      postCount: posts.length,
      chunkCount: chunks.length,
      builtAt: new Date().toISOString(),
    },
    chunks: chunks.map((chunk, index) => ({
      postSlug: chunk.postSlug,
      sectionTitle: chunk.sectionTitle,
      content: chunk.content,
      anchor: chunk.anchor,
      title: chunk.metadata.title ?? chunk.postSlug,
      embedding: embedding.vectors[index],
    })),
  };
  fs.writeFileSync(jsonPath, JSON.stringify(jsonPayload));

  console.log(`[4/4] 写入 SQLite：${DB_PATH}`);
  console.log(`[5/5] 写入 JSON  ：${jsonPath}`);
  console.log("");
  console.log("=== 索引统计 ===");
  console.log(`  文章数        : ${posts.length}`);
  console.log(`  chunk 数      : ${chunks.length}`);
  console.log(`  章节数        : ${sectionCount.c}`);
  console.log(`  平均 token    : ${avgTokens.toFixed(1)}`);
  console.log(`  向量维度      : ${embedding.dim}`);
  console.log(`  Embedding     : ${embedding.provider} / ${embedding.model}`);
  console.log(`  数据库大小    : ${formatBytes(fs.statSync(DB_PATH).size)}`);
  console.log(`  JSON 大小     : ${formatBytes(fs.statSync(jsonPath).size)}`);
  console.log("");
  console.log("完成 ✅");
}

main().catch((error) => {
  console.error("索引构建失败：", error);
  process.exit(1);
});
