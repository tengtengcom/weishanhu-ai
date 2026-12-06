import type { PostFrontmatter, PostCTA } from "../../types/post";

const AUDIENCES = ["亲子", "情侣", "摄影", "老人", "学生"];
const BUDGETS = ["低", "中", "高"];

function fail(fileName: string, msg: string): never {
  throw new Error(`[frontmatter] ${fileName}: ${msg}`);
}

/** 把 frontmatter 里的数组/字符串统一成字符串数组 */
function toStringArray(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value
      .map((v) => String(v).trim())
      .filter((v) => v.length > 0);
  }
  if (typeof value === "string") {
    return value
      .split(/[,，、\s]+/)
      .map((v) => v.trim())
      .filter((v) => v.length > 0);
  }
  return [];
}

/** 把 Date 或字符串统一成 YYYY-MM-DD */
function toISODate(value: unknown): string {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString().slice(0, 10);
  }
  const raw = String(value ?? "").trim();
  const matched = raw.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (matched) return `${matched[1]}-${matched[2]}-${matched[3]}`;
  const parsed = new Date(raw);
  if (!Number.isNaN(parsed.getTime())) return parsed.toISOString().slice(0, 10);
  return "";
}

function parseCta(value: unknown): PostCTA {
  if (value && typeof value === "object") {
    const obj = value as Record<string, unknown>;
    return {
      text: String(obj.text ?? "查看攻略").trim(),
      url: String(obj.url ?? "https://example.com/weishan-cps").trim(),
    };
  }
  return { text: "查看详情", url: "https://example.com/weishan-cps" };
}

/**
 * 校验并规范化 Markdown frontmatter，输出 PostFrontmatter。
 * 必填：slug / title / description / publishDate；其余字段给默认值。
 */
export function parseFrontmatter(
  data: Record<string, unknown>,
  fileName: string,
): PostFrontmatter {
  const slug = String(data.slug ?? "").trim();
  if (!slug) fail(fileName, "缺少 slug");
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    fail(fileName, `slug "${slug}" 必须是英文小写短横线格式`);
  }

  const title = String(data.title ?? "").trim();
  if (!title) fail(fileName, "缺少 title");

  const description = String(data.description ?? "").trim();
  if (!description) fail(fileName, "缺少 description");

  const publishDate = toISODate(data.publishDate);
  if (!publishDate) fail(fileName, `publishDate 无效：${String(data.publishDate)}`);

  const audience = toStringArray(data.audience).filter((a) => AUDIENCES.includes(a));

  let budget = String(data.budget ?? "中").trim();
  if (!BUDGETS.includes(budget)) budget = "中";

  const duration = String(data.duration ?? "1天").trim() || "1天";

  const readingTimeRaw = Number(data.readingTime);
  const readingTime =
    Number.isFinite(readingTimeRaw) && readingTimeRaw > 0 ? Math.round(readingTimeRaw) : 8;

  const coverImage = data.coverImage ? String(data.coverImage).trim() : undefined;

  return {
    slug,
    title,
    description,
    tags: toStringArray(data.tags),
    coverImage,
    publishDate,
    readingTime,
    audience,
    budget,
    duration,
    cta: parseCta(data.cta),
  };
}
