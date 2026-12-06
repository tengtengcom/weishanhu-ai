import type { Post } from "../../types/post";

export interface Chunk {
  /** 稳定 ID，格式 postSlug#序号 */
  chunkId: string;
  postSlug: string;
  /** 二级标题；导语/概览用固定标题 */
  sectionTitle: string;
  /** 章节对应的标题原文（用于详情页深链接锚点） */
  anchor: string;
  content: string;
  /** 估算 token 数 */
  tokenCount: number;
  metadata: {
    title: string;
    tags: string[];
    audience: string[];
    budget: string;
    duration: string;
    publishDate: string;
  };
}

const TARGET_CHARS = 260;
const MAX_CHARS = 380;
const MIN_CHARS = 100;

/** 粗略估算 token：中文字符约 1 token，英文约 4 字符 1 token */
export function estimateTokens(text: string): number {
  const cjk = (text.match(/[\u4e00-\u9fa5]/g) ?? []).length;
  const latin = text.length - cjk;
  return Math.ceil(cjk + latin / 4);
}

/** 按句末标点把超长段落切开 */
function splitLongParagraph(paragraph: string): string[] {
  if (paragraph.length <= MAX_CHARS) return [paragraph];

  const sentences = paragraph.match(/[^。！？!?；;\n]+[。！？!?；;]?/g) ?? [paragraph];
  const pieces: string[] = [];
  let buffer = "";

  for (const sentence of sentences) {
    if (buffer.length + sentence.length > MAX_CHARS && buffer.length > 0) {
      pieces.push(buffer.trim());
      buffer = "";
    }
    buffer += sentence;
  }
  if (buffer.trim()) pieces.push(buffer.trim());

  return pieces;
}

/** 把一段正文按目标长度打包成若干 chunk */
function packParagraphs(paragraphs: string[]): string[] {
  const packed: string[] = [];
  let buffer = "";

  const pushBuffer = () => {
    const text = buffer.trim();
    if (text) packed.push(text);
    buffer = "";
  };

  for (const paragraph of paragraphs) {
    for (const piece of splitLongParagraph(paragraph)) {
      if (buffer.length === 0) {
        buffer = piece;
        continue;
      }
      if (buffer.length + piece.length + 2 <= TARGET_CHARS) {
        buffer += `\n\n${piece}`;
      } else {
        pushBuffer();
        buffer = piece;
      }
    }
  }
  pushBuffer();

  // 太短的尾块并入上一块，避免碎片
  if (packed.length > 1 && packed[packed.length - 1].length < MIN_CHARS) {
    const tail = packed.pop() as string;
    packed[packed.length - 1] += `\n\n${tail}`;
  }

  return packed;
}

/** 拆出以 `## ` / `### ` 开头的章节，H3 会带上所属 H2 作为路径前缀 */
function splitSections(body: string): { title: string; anchor: string; text: string }[] {
  const sections: { title: string; anchor: string; text: string }[] = [];
  const lines = body.split("\n");

  let h2 = "";
  let currentTitle = "导语";
  let currentAnchor = "";
  let currentLines: string[] = [];

  const flush = () => {
    const text = currentLines.join("\n").trim();
    if (text) sections.push({ title: currentTitle, anchor: currentAnchor, text });
    currentLines = [];
  };

  for (const line of lines) {
    if (/^##\s+/.test(line)) {
      flush();
      h2 = line.replace(/^##\s+/, "").trim();
      currentTitle = h2;
      currentAnchor = h2;
    } else if (/^###\s+/.test(line)) {
      flush();
      const h3 = line.replace(/^###\s+/, "").trim();
      currentTitle = h2 ? `${h2} › ${h3}` : h3;
      currentAnchor = h3;
    } else {
      currentLines.push(line);
    }
  }
  flush();

  return sections;
}

/** 把一篇文章切分成 chunk 列表 */
export function chunkPost(post: Post): Chunk[] {
  const metadata = {
    title: post.title,
    tags: post.tags,
    audience: post.audience,
    budget: post.budget,
    duration: post.duration,
    publishDate: post.publishDate,
  };

  const drafts: { sectionTitle: string; anchor: string; content: string }[] = [];

  // 文章概览块：标题 + 摘要 + 标签，方便回答"推荐/概览"类问题
  drafts.push({
    sectionTitle: "文章概览",
    anchor: "",
    content: [
      `《${post.title}》`,
      post.description,
      `标签：${post.tags.join("、")}；适合：${post.audience.join("、")}；预算：${post.budget}；时长：${post.duration}`,
    ].join("\n"),
  });

  for (const section of splitSections(post.body)) {
    const paragraphs = section.text
      .split(/\n{2,}/)
      .map((item) => item.replace(/\s+$/g, "").trim())
      .filter((item) => item.length > 0);

    const packed = packParagraphs(paragraphs);
    packed.forEach((text, index) => {
      drafts.push({
        sectionTitle: index === 0 ? section.title : `${section.title}（续）`,
        anchor: section.anchor,
        content: index === 0 ? `${section.title}\n\n${text}` : text,
      });
    });
  }

  return drafts.map((draft, index) => ({
    chunkId: `${post.slug}#${index}`,
    postSlug: post.slug,
    sectionTitle: draft.sectionTitle,
    anchor: draft.anchor,
    content: draft.content,
    tokenCount: estimateTokens(draft.content),
    metadata,
  }));
}
