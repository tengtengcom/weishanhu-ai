import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { embedTexts, type EmbeddingProvider } from "./embedding";

export interface RetrievedChunk {
  /** chunk 正文 */
  content: string;
  /** 来源文章 slug */
  postSlug: string;
  /** 来源文章标题 */
  postTitle: string;
  /** 章节展示名（可能带 H2 › H3 路径） */
  sectionTitle: string;
  /** 章节标题原文，用于详情页锚点 */
  anchor: string;
  /** 余弦相似度 0-1 */
  score: number;
}

const DB_PATH = path.join(process.cwd(), "data", "vector-index.sqlite");

let db: Database.Database | null = null;
let dbUnavailable = false;

function getDb(): Database.Database | null {
  if (db) return db;
  if (dbUnavailable) return null;
  if (!fs.existsSync(DB_PATH)) {
    dbUnavailable = true;
    return null;
  }
  db = new Database(DB_PATH, { readonly: true, fileMustExist: true });
  return db;
}

function cosine(a: number[], b: number[]): number {
  const length = Math.min(a.length, b.length);
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < length; i += 1) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

interface ChunkRow {
  post_slug: string;
  section_title: string;
  content: string;
  embedding: string;
  metadata: string;
}

export interface IndexInfo {
  provider: EmbeddingProvider;
  model: string;
  dim: number;
  chunkCount: number;
}

/** 读取索引元信息（构建索引时用的 embedding 提供方），用于保证 query 与文档向量同源 */
export function getIndexInfo(): IndexInfo | null {
  const database = getDb();
  if (!database) return null;
  const rows = database.prepare("SELECT key, value FROM index_meta").all() as {
    key: string;
    value: string;
  }[];
  const map = new Map(rows.map((row) => [row.key, row.value]));
  return {
    provider: (map.get("provider") as EmbeddingProvider) ?? "local-hash",
    model: map.get("model") ?? "unknown",
    dim: Number(map.get("dim") ?? 0),
    chunkCount: Number(map.get("chunk_count") ?? 0),
  };
}

/**
 * 相似度阈值：低于该分数的参考资料视为不相关。
 * bge-m3 语义向量区分度更高，用 0.3；本地哈希向量分布整体偏低，用 0.24。
 */
export function getRelevanceThreshold(): number {
  const info = getIndexInfo();
  return info?.provider === "siliconflow" ? 0.3 : 0.24;
}

/**
 * 向量检索：把 query 转成向量后与索引中的 chunk 计算余弦相似度，返回 topK。
 * 索引不存在时返回空数组（由调用方决定如何兜底）。
 */
export async function retrieve(query: string, topK = 6): Promise<RetrievedChunk[]> {
  const trimmed = query.trim();
  if (!trimmed) return [];

  const database = getDb();
  if (!database) return [];

  const info = getIndexInfo();
  const provider = info?.provider ?? "local-hash";
  if (provider === "siliconflow" && !process.env.SILICONFLOW_API_KEY?.trim()) {
    throw new Error("索引由 bge-m3 构建，但当前未配置 SILICONFLOW_API_KEY，无法匹配向量");
  }

  const rows = database
    .prepare(
      "SELECT post_slug, section_title, content, embedding, metadata FROM chunks",
    )
    .all() as ChunkRow[];
  if (rows.length === 0) return [];

  const { vectors } = await embedTexts([trimmed], { provider });
  const queryVector = vectors[0];

  const scored = rows.map((row) => {
    let embedding: number[] = [];
    try {
      embedding = JSON.parse(row.embedding) as number[];
    } catch {
      embedding = [];
    }
    let metadata: { title?: string; anchor?: string } = {};
    try {
      metadata = JSON.parse(row.metadata) as { title?: string; anchor?: string };
    } catch {
      metadata = {};
    }
    return {
      content: row.content,
      postSlug: row.post_slug,
      postTitle: metadata.title ?? row.post_slug,
      sectionTitle: row.section_title,
      anchor: metadata.anchor ?? "",
      score: cosine(queryVector, embedding),
    } satisfies RetrievedChunk;
  });

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, Math.max(1, topK));
}
