import fs from "node:fs";
import path from "node:path";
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

const INDEX_PATH = path.join(process.cwd(), "data", "vector-index.json");

let cachedIndex: IndexOnDisk | null | undefined = undefined;

interface ChunkOnDisk {
  postSlug: string;
  sectionTitle: string;
  content: string;
  anchor: string;
  title: string;
  embedding: number[];
}

interface IndexOnDisk {
  info: {
    provider: EmbeddingProvider;
    model: string;
    dim: number;
    postCount: number;
    chunkCount: number;
    builtAt: string;
  };
  chunks: ChunkOnDisk[];
}

function loadIndex(): IndexOnDisk | null {
  if (cachedIndex !== undefined) return cachedIndex;
  if (!fs.existsSync(INDEX_PATH)) {
    cachedIndex = null;
    return null;
  }
  try {
    const raw = fs.readFileSync(INDEX_PATH, "utf8");
    cachedIndex = JSON.parse(raw) as IndexOnDisk;
    return cachedIndex;
  } catch {
    cachedIndex = null;
    return null;
  }
}

export interface IndexInfo {
  provider: EmbeddingProvider;
  model: string;
  dim: number;
  chunkCount: number;
}

/** 读取索引元信息，用于保证 query 与文档向量同源 */
export function getIndexInfo(): IndexInfo | null {
  const index = loadIndex();
  if (!index) return null;
  return {
    provider: index.info.provider,
    model: index.info.model,
    dim: index.info.dim,
    chunkCount: index.info.chunkCount,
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

/**
 * 向量检索：把 query 转成向量后与索引中的 chunk 计算余弦相似度，返回 topK。
 * 索引不存在时返回空数组（由调用方决定如何兜底）。
 */
export async function retrieve(query: string, topK = 6): Promise<RetrievedChunk[]> {
  const trimmed = query.trim();
  if (!trimmed) return [];

  const index = loadIndex();
  if (!index || index.chunks.length === 0) return [];

  const provider = index.info.provider;
  if (provider === "siliconflow" && !process.env.SILICONFLOW_API_KEY?.trim()) {
    throw new Error("索引由 bge-m3 构建，但当前未配置 SILICONFLOW_API_KEY，无法匹配向量");
  }

  const { vectors } = await embedTexts([trimmed], { provider });
  const queryVector = vectors[0];

  const scored = index.chunks.map((chunk) => ({
    content: chunk.content,
    postSlug: chunk.postSlug,
    postTitle: chunk.title,
    sectionTitle: chunk.sectionTitle,
    anchor: chunk.anchor,
    score: cosine(queryVector, chunk.embedding),
  }));

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, Math.max(1, topK));
}
