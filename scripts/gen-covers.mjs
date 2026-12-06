import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";

/**
 * 生成占位封面图（SVG），并统一 frontmatter 的 coverImage 路径。
 * 用法：npm run gen:covers
 */

const ROOT = process.cwd();
const POSTS_DIR = path.join(ROOT, "content", "posts");
const OUT_DIR = path.join(ROOT, "public", "images", "cover");

const PALETTES = [
  ["#0f766e", "#14b8a6", "#99f6e4"],
  ["#155e75", "#0891b2", "#a5f3fc"],
  ["#1e3a8a", "#3b82f6", "#bfdbfe"],
  ["#7c2d12", "#ea580c", "#fed7aa"],
  ["#134e4a", "#2dd4bf", "#ccfbf1"],
  ["#4c1d95", "#8b5cf6", "#ddd6fe"],
];

function paletteFor(slug) {
  let sum = 0;
  for (const ch of slug) sum += ch.charCodeAt(0);
  return PALETTES[sum % PALETTES.length];
}

function escapeXml(text) {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function wrap(title, perLine = 13, maxLines = 2) {
  const lines = [];
  for (let i = 0; i < title.length && lines.length < maxLines; i += perLine) {
    lines.push(title.slice(i, i + perLine));
  }
  if (title.length > perLine * maxLines) {
    lines[lines.length - 1] = `${lines[lines.length - 1].slice(0, perLine - 1)}…`;
  }
  return lines;
}

function buildSvg(title, tags, slug) {
  const [from, to, light] = paletteFor(slug);
  const lines = wrap(title);
  const lineHeight = 62;
  const startY = 300 - ((lines.length - 1) * lineHeight) / 2;

  const titleText = lines
    .map(
      (line, index) =>
        `<text x="80" y="${startY + index * lineHeight}" font-size="52" font-weight="700" fill="#ffffff">${escapeXml(line)}</text>`,
    )
    .join("\n    ");

  const tagText = tags
    .slice(0, 3)
    .map((tag, index) => {
      const x = 80 + index * 132;
      return `<g><rect x="${x}" y="470" width="116" height="38" rx="19" fill="#ffffff" opacity="0.18"/><text x="${x + 58}" y="495" font-size="20" fill="${light}" text-anchor="middle">${escapeXml(tag)}</text></g>`;
    })
    .join("\n    ");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="675" viewBox="0 0 1200 675" role="img" aria-label="${escapeXml(title)}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${from}"/>
      <stop offset="100%" stop-color="${to}"/>
    </linearGradient>
    <radialGradient id="glow" cx="80%" cy="15%" r="60%">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.28"/>
      <stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1200" height="675" fill="url(#bg)"/>
  <rect width="1200" height="675" fill="url(#glow)"/>
  <circle cx="1010" cy="520" r="180" fill="#ffffff" opacity="0.07"/>
  <circle cx="1120" cy="180" r="90" fill="#ffffff" opacity="0.09"/>
  <text x="80" y="150" font-size="24" letter-spacing="6" fill="${light}" opacity="0.9">微山湖 · AI 智能攻略</text>
  ${titleText}
  ${tagText}
  <text x="80" y="600" font-size="20" fill="${light}" opacity="0.75">weishanhu-ai · 攻略占位封面</text>
</svg>
`;
}

function run() {
  if (!fs.existsSync(POSTS_DIR)) {
    console.error("未找到 content/posts 目录");
    process.exit(1);
  }
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const files = fs.readdirSync(POSTS_DIR).filter((name) => name.endsWith(".md"));
  let generated = 0;
  let rewritten = 0;

  for (const fileName of files) {
    const filePath = path.join(POSTS_DIR, fileName);
    const raw = fs.readFileSync(filePath, "utf8");
    const { data } = matter(raw);
    const slug = String(data.slug ?? path.basename(fileName, ".md"));
    const title = String(data.title ?? slug);
    const tags = Array.isArray(data.tags) ? data.tags.map(String) : [];

    const coverPath = `/images/cover/${slug}.svg`;
    fs.writeFileSync(path.join(OUT_DIR, `${slug}.svg`), buildSvg(title, tags, slug), "utf8");
    generated += 1;

    if (data.coverImage !== coverPath) {
      const next = raw.replace(/^coverImage:.*$/m, `coverImage: ${coverPath}`);
      if (next !== raw) {
        fs.writeFileSync(filePath, next, "utf8");
        rewritten += 1;
      }
    }
  }

  console.log(`生成封面 ${generated} 张 → public/images/cover/`);
  console.log(`统一 coverImage 路径 ${rewritten} 篇`);
}

run();
