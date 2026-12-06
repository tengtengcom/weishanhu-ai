/**
 * 攻略文章数据模型
 */

/** 变现 CTA（携程/美团联盟链接） */
export interface PostCTA {
  /** 按钮文案 */
  text: string;
  /** 联盟链接（占位） */
  url: string;
}

/** Markdown frontmatter 解析后的元信息（不含正文） */
export interface PostFrontmatter {
  /** URL 路径（英文短横线） */
  slug: string;
  /** 中文标题 */
  title: string;
  /** meta description（155 字内） */
  description: string;
  /** 标签数组 */
  tags: string[];
  /** 封面图路径 */
  coverImage?: string;
  /** ISO 日期，格式 YYYY-MM-DD */
  publishDate: string;
  /** 阅读时长（分钟） */
  readingTime: number;
  /** 目标受众：亲子 / 情侣 / 摄影 / 老人 / 学生 */
  audience: string[];
  /** 预算档位：低 / 中 / 高 */
  budget: string;
  /** 游玩时长：半天 / 1天 / 2天3晚 */
  duration: string;
  /** 变现 CTA */
  cta: PostCTA;
}

/** 完整文章（元信息 + Markdown 正文） */
export interface Post extends PostFrontmatter {
  /** Markdown 正文（不含 frontmatter） */
  body: string;
}

/** 列表页使用的精简文章（不带正文） */
export type PostMeta = Omit<Post, "body">;
