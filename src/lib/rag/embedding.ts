/**
 * Embedding 提供方封装。
 *
 * 优先调用硅基流动（SiliconFlow）的 bge-m3 接口；
 * 未配置 SILICONFLOW_API_KEY 或接口不可用时，降级为本地确定性哈希向量，
 * 保证索引构建流程在离线环境下也能跑通（仅供开发和检索链路自测）。
 */

export const EMBEDDING_DIM = 1024;
export const EMBEDDING_MODEL = "BAAI/bge-m3";

const SILICONFLOW_ENDPOINT = "https://api.siliconflow.cn/v1/embeddings";
const BATCH_SIZE = 16;

export type EmbeddingProvider = "siliconflow" | "local-hash";

export interface EmbeddingOutput {
  vectors: number[][];
  provider: EmbeddingProvider;
  model: string;
  dim: number;
}

async function requestSiliconFlow(texts: string[], apiKey: string): Promise<number[][]> {
  const response = await fetch(SILICONFLOW_ENDPOINT, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: EMBEDDING_MODEL,
      input: texts,
      encoding_format: "float",
    }),
    signal: AbortSignal.timeout(60_000),
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(`SiliconFlow ${response.status}: ${detail.slice(0, 300)}`);
  }

  const json = (await response.json()) as {
    data?: { index?: number; embedding: number[] }[];
  };
  if (!json.data?.length) throw new Error("SiliconFlow 返回空向量");

  return json.data
    .slice()
    .sort((a, b) => (a.index ?? 0) - (b.index ?? 0))
    .map((item) => item.embedding);
}

/* ---------------- 本地确定性哈希向量（离线降级） ---------------- */

function fnv1a(str: string): number {
  let hash = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function tokenize(text: string): string[] {
  const lower = text.toLowerCase();
  const tokens: string[] = [];

  for (const word of lower.match(/[a-z0-9]+/g) ?? []) tokens.push(word);

  const cjk = lower.match(/[\u4e00-\u9fa5]/g) ?? [];
  for (let i = 0; i < cjk.length; i += 1) {
    tokens.push(cjk[i]);
    if (i + 1 < cjk.length) tokens.push(cjk[i] + cjk[i + 1]);
  }

  return tokens;
}

function localHashEmbed(text: string): number[] {
  const vector = new Array<number>(EMBEDDING_DIM).fill(0);
  const counts = new Map<string, number>();
  for (const token of tokenize(text)) {
    counts.set(token, (counts.get(token) ?? 0) + 1);
  }

  for (const [token, tf] of counts) {
    const hash = fnv1a(token);
    const index = hash % EMBEDDING_DIM;
    const sign = (hash >>> 16) & 1 ? 1 : -1;
    vector[index] += sign * (1 + Math.log(tf));
  }

  let norm = 0;
  for (const value of vector) norm += value * value;
  norm = Math.sqrt(norm) || 1;
  return vector.map((value) => value / norm);
}

/**
 * 批量生成向量。
 * @param texts 文本数组
 * @param options.provider 强制指定提供方（默认自动探测）
 */
export async function embedTexts(
  texts: string[],
  options: { provider?: EmbeddingProvider } = {},
): Promise<EmbeddingOutput> {
  const apiKey = process.env.SILICONFLOW_API_KEY?.trim();
  const provider = options.provider ?? (apiKey ? "siliconflow" : "local-hash");

  if (provider === "siliconflow" && apiKey) {
    const vectors: number[][] = [];
    for (let i = 0; i < texts.length; i += BATCH_SIZE) {
      const batch = texts.slice(i, i + BATCH_SIZE);
      vectors.push(...(await requestSiliconFlow(batch, apiKey)));
    }
    return {
      vectors,
      provider: "siliconflow",
      model: EMBEDDING_MODEL,
      dim: vectors[0]?.length ?? EMBEDDING_DIM,
    };
  }

  return {
    vectors: texts.map(localHashEmbed),
    provider: "local-hash",
    model: "local-hash-1024",
    dim: EMBEDDING_DIM,
  };
}
