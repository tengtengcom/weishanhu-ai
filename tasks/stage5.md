# Stage 5：部署 + SEO + 联盟链接 + 数据回流

## 目标

生产上线，SEO 生效，CPS 变现链接就位，GA4 埋点数据回流。

## 前置

- Stage 4 已完成
- `.env.local` 里有 `VERCEL_TOKEN`
- 注册好 Vercel 账号 + GitHub 仓库

## Prompts（按顺序发给 Trae AI）

### Prompt 5.1：Next.js 生产优化

```
1. next.config.mjs 配置：
   - images: remotePatterns 允许 example.com 和 unsplash 占位
   - reactStrictMode: true
   - eslint 忽略 during build

2. 全站 metadata API：
   - metadataBase: https://weishanhu-ai.vercel.app
   - 默认 title / description / og 标签
   - 每篇文章页面单独 metadata

3. 生成 sitemap.xml：
   - 静态写 src/app/sitemap.ts
   - 遍历所有 Post，输出 URL + lastModified + priority

4. 生成 robots.txt：
   - src/app/robots.ts
   - 允许所有爬虫
   - 指向 sitemap
```

### Prompt 5.2：JSON-LD 结构化数据

```
每篇文章详情页生成 3 类 JSON-LD：

1. Article 类型：
   - headline, description, author, datePublished, image

2. TouristDestination 类型：
   - name, description, geo（微山湖 GPS：34.75, 116.72）
   - amenityFeature（餐饮、停车、WiFi）

3. FAQPage 类型（部分文章带）：
   - 常见问题 3-5 条，帮搜索引擎直接展示

写入 src/lib/seo/jsonld.ts，导出三个构造器。
```

### Prompt 5.3：CPS 联盟链接改造

```
1. 在 src/lib/cps.ts 定义 CTA 配置：

const CPS_LINKS = {
  ctrip_weishan_ticket: "https://example.com/ctrip-union?post=weishan-dao-2day",
  ctrip_weishan_dao_package: "https://example.com/ctrip-union?post=package",
  meituan_fisherman_house: "https://example.com/meituan-union?post=fisherman"
}

2. 所有 CTA 按钮点击时：
   - 记录转化事件（GA4）
   - 新窗口打开链接（rel="nofollow sponsored"）

3. 联盟链接先占位，后期填入真实 CPS 链接（携程联盟/美团联盟/抖音来客）

4. 记录点击转化：
   - POST /api/track
   - 事件：cta_click, post_view, chat_session_start
```

### Prompt 5.4：GA4 + Plausible 双埋点

```
1. package.json 加 next-plugin-google-analytics

2. next.config.mjs 配置 GA4：
   - measurementId: 从 env 读 GA_MEASUREMENT_ID
   - pageViews / event 都自动上报

3. 手动上报关键事件：
   - page_view（自动）
   - post_view（进入详情页）
   - chat_session（进入 /chat）
   - cta_click（点击联盟按钮）

4. 同时上 Plausible（作为 GA4 备用，国内可访问）：
   - 在 layout.tsx head 注入 Plausible 脚本
   - 手动上报同一批事件

不要装 analytics 框架，用原生事件 + 直接脚本。
```

### Prompt 5.5：Vercel 部署

```
1. 项目 push 到 GitHub 仓库（用户提供 remote）

2. 在 Vercel 导入仓库，构建配置：
   - Framework: Next.js
   - Build Command: npm run build
   - Output: .next

3. .env 配置：
   - DEEPSEEK_API_KEY
   - SENSENOVA_API_KEY（如用）
   - GA_MEASUREMENT_ID
   - PLAUSIBLE_DOMAIN

4. 部署后：
   - 验证首页 200
   - 验证 /posts 页面 200
   - 验证 /chat 页面 200
   - 验证 sitemap.xml 可访问
   - 验证 robots.txt 可访问

5. 绑定自定义域名（如果用户有）
```

### Prompt 5.6：性能 & Lighthouse

```
1. 用 lighthouse 跑一次生产 URL
2. 目标分数：
   - Performance > 90
   - SEO > 95
   - Accessibility > 90
   - Best Practices > 90

3. 如果低于目标，优化：
   - 图片用 next/image 压缩
   - 字体自托管（subfont）
   - 关键 CSS 内联
   - JS 代码分割
```

### Prompt 5.7：终验 & 提交

```
最终检查清单：
- [ ] 生产 URL 首页返回 200
- [ ] sitemap.xml 存在，含 30+ 文章 URL
- [ ] robots.txt 存在
- [ ] GA4 事件正常上报（去 GA4 后台看 Realtime）
- [ ] Plausible 有数据回流
- [ ] Lighthouse Performance > 90
- [ ] 移动端访问首页不报错
- [ ] git commit -m "stage5: deploy + SEO + CPS"
```

## 验收标准

- [ ] 生产环境可访问
- [ ] SEO 三件套：sitemap / robots / JSON-LD 齐全
- [ ] GA4 后台 Realtime 看到 page_view
- [ ] Lighthouse SEO > 95
- [ ] CTA 按钮点击有转化事件上报
- [ ] 移动端 LCP < 2.5s

## 部署后的运营 checklist（给人类）

上线后 30 天内要做的事：

1. **Google Search Console 验证**（5 分钟）
2. **Baidu Webmaster 验证**（5 分钟，填验证码）
3. **提交 sitemap 到 Google + Baidu**（1 分钟）
4. **申请携程联盟**（3-7 天审核）
5. **申请美团联盟**（3-7 天审核）
6. **注册抖音来客**（可选，如果做抖音引流）
7. **每周更新 1 篇新攻略**（保持新鲜度）
8. **每月复盘数据**：CTR、CPS 转化、AI 使用率

## 常见坑

- Vercel 免费版有带宽限制（100GB/月），起步够
- Google 收录慢（1-4 周），别急
- Baidu 收录更快（1-2 天），但权重低
- GA4 数据有 24 小时延迟，看 Plausible 更实时
