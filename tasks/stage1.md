# Stage 1：项目骨架 + Next.js 初始化

## 目标

搭好 Next.js 15 + Tailwind + TypeScript 骨架，跑起来首页。

## 前置

- Node 22+ 已装
- 项目根目录：`C:\Users\lteng\Documents\trae_projects\weishanhu-ai`
- 不修改已有 `weishanhu/`、`weishanhu2/`、`weishanhu_backup/`

## Prompts（按顺序发给 Trae AI）

### Prompt 1.1：初始化项目

```
在当前项目根目录初始化一个 Next.js 15 项目，要求：
- App Router 架构
- TypeScript
- Tailwind CSS
- ESLint
- 不要创建额外的目录结构（Next.js 默认即可）

初始化完成后在根目录写一个 .gitignore（覆盖 node_modules/.next/.env*.local），
并 git init 提交初始 commit。

不要启动开发服务器，只做初始化和提交。
```

### Prompt 1.2：配置目录结构

```
按如下目录结构组织代码，不要放业务代码，只建空目录和占位文件：

src/
  app/                    ← Next.js App Router
    page.tsx              ← 首页
    layout.tsx
    globals.css
    posts/                ← 攻略文章列表（stage2 填充）
    post/[slug]/          ← 单篇攻略（stage2 填充）
    chat/                 ← AI 对话入口（stage3 填充）
    api/                  ← API routes（stage3 填充）
      chat/route.ts       ← AI 助手 API 占位
      subscribe/route.ts  ← 邮箱订阅占位
  components/
    ui/                   ← 通用 UI 组件
    layout/               ← Header / Footer / Nav
    ai/                   ← AI 相关组件（stage3 填充）
  lib/
    db/                   ← 数据库（stage2 填充）
    rag/                  ← RAG 引擎（stage3 填充）
    user/                 ← 用户档案（stage4 填充）
  types/                  ← TypeScript 类型定义
    post.ts
    user.ts
    message.ts

.env.example 里写：
DEEPSEEK_API_KEY=
SENSENOVA_API_KEY=
SENSENOVA_BASE_URL=https://token.sensenova.cn/v1
VERCEL_TOKEN=
PLAUSIBLE_DOMAIN=

不要启动 dev server，不要装业务依赖。
```

### Prompt 1.3：写基础布局

```
写首页 page.tsx，要求：
- 使用 Tailwind 做响应式布局
- 顶部：Hero section，标题「微山湖 · AI 智能攻略」，副标题「用 AI 帮你规划完美行程」
- 中间：3 个功能入口卡片（攻略浏览、AI 助手、行程规划）
- 底部：Footer，包含 GitHub / 微信 / 邮箱占位
- 移动端适配

写 Header 组件（sticky top、logo + 导航菜单：首页 / 攻略 / AI 助手）
写 Footer 组件（版权 + 备案占位）

不要放真实链接（href="#" 即可），不要装额外 UI 库（shadcn 等）。
```

### Prompt 1.4：验证 & 提交

```
运行 npm run build 验证能否编译通过。
通过则 git add . && git commit -m "stage1: project skeleton"。
失败则修复后重试，直到通过。
```

## 验收标准

- [ ] `npm install` 成功
- [ ] `npm run build` 成功，无报错
- [ ] `npm run dev` 起服务，访问 http://localhost:3000 返回 200
- [ ] 首页有 Hero section + 3 个入口卡片 + Footer
- [ ] 移动端缩放浏览器窗口，布局不错乱
- [ ] `.env.example` 存在，含 5 个环境变量占位
- [ ] `git log` 至少 1 个 commit

## 常见坑

- Next.js 15 需要 Node 18.18+，我们 22 满足
- Tailwind 4.x 和 3.x 配置方式不同，用 Next.js 默认（Tailwind 4）
- 如果装包慢，用 `npm install --registry=https://registry.npmmirror.com`

## 交付

一份可运行、可编译、结构清晰的 Next.js 骨架，供后续 stage 填充业务逻辑。
