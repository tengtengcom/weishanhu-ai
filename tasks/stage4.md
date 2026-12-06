# Stage 4：用户档案 + 个性化推荐

## 目标

AI 越用越懂用户。对话中识别用户偏好（受众、预算、时长、兴趣），存档案，后续对话自动应用。

## 前置

- Stage 3 已完成（AI Chat 能跑）

## Prompts（按顺序发给 Trae AI）

### Prompt 4.1：设计档案数据模型

```
在 src/types/user.ts 定义 UserProfile：

interface UserProfile {
  sessionId: string           // 匿名 ID（cookie/localStorage）
  audience?: string[]         // ["亲子","情侣","摄影","老人"]
  budget?: string             // "低"(<300) / "中"(300-800) / "高"(>800)
  duration?: string           // "半天" / "1天" / "2天3晚"
  interests: string[]         // 兴趣标签：["荷花","红色旅游","美食","摄影"]
  visitedPosts: string[]      // 看过的文章 slug
  chatHistory: Message[]      // 对话历史（滚动保留最近 20 轮）
  createdAt: string
  updatedAt: string
}

存储在 localStorage（无需注册）。
```

### Prompt 4.2：写档案管理器

```
在 src/lib/user/profile.ts 写 hook useUserProfile：

- 从 localStorage 读，如无则创建空档案
- 提供方法：
  - updateProfile(partial): 合并更新
  - addChatMessage(msg): 追加对话
  - getPromptInjection(): 生成注入 system prompt 的用户档案片段

promptInjection 格式示例：
「用户档案：
- 受众：亲子
- 预算：中（300-800 元）
- 时长：1 天
- 兴趣：荷花观赏、摄影
- 最近浏览：[weishan-dao-2day, weishan-dao-huahua]

请针对这些偏好优化回答。」
```

### Prompt 4.3：从对话中提取偏好

```
在 src/lib/user/extractor.ts 写函数 extractPreferences(messages: Message[]): Partial<UserProfile>

用正则 + 关键词匹配从用户消息里抽取：
- 受众：匹配"孩子/宝宝/父母/老人/情侣/学生/带娃"等
- 预算：匹配数字 100/200/300/500/1000 等 + "元/块/预算/便宜/贵"
- 时长：匹配"半天/一天/两天/三天/周末/假期"
- 兴趣：匹配"荷花/摄影/红色/大运河/美食/亲子"

不需要调 LLM 做抽取（成本高、慢），先做规则抽取。

抽取到的字段合并到 profile 里（不覆盖已有值，只累加）。
```

### Prompt 4.4：改 Chat API 支持档案

```
修改 src/app/api/chat/route.ts：

1. 请求体接收 sessionId（前端从 localStorage 读，每次带上）
2. 从服务端缓存（或简单 map）读该 sessionId 的档案
3. 把档案注入 system prompt（在 stage3 的 prompt 前加一段）
4. 处理完回答后，跑 extractPreferences 更新档案
5. 档案存内存（生产上换 Redis 或 DB）

由于档案目前存客户端 localStorage，简化：
- 前端每次请求把 profile 也带上（JSON 序列化）
- 后端不用存，只做 prompt 拼装
```

### Prompt 4.5：个性化首页推荐

```
修改首页 page.tsx：

- 有档案时（localStorage 有 profile），Hero 下方加"为你推荐"卡片
- 推荐逻辑：根据 audience/budget/interests 从 30 篇攻略里 filter + 排序
- 排序权重：受众匹配 40% + 预算匹配 30% + 兴趣交集 30%
- 显示 3 张推荐卡片，每张卡带"为什么推荐"的一行文案

无档案时显示通用 Top 3。
```

### Prompt 4.6：验证 & 提交

```
1. 首次访问，注册"我带 3 岁孩子，预算 500"，AI 应该记住
2. 再问"预算 200 元能玩什么"，AI 应该同时用当前问题和历史档案回答
3. 关闭页面重开，档案保留
4. 首页显示"为你推荐"卡片
5. git commit -m "stage4: user profile + personalization"
```

## 验收标准

- [ ] 首次访问无档案，AI 通用回答
- [ ] 输入含偏好信息的对话后，档案自动更新
- [ ] 关闭浏览器重开，档案保留（localStorage）
- [ ] 首页"为你推荐"根据档案变化
- [ ] AI 回答中体现档案（如"你上次提到带孩子..."）
- [ ] 清除档案按钮能清空

## 常见坑

- localStorage 有 5MB 限制，聊天历史滚动保留最近 20 轮即可
- 偏好抽取用规则不做 LLM，成本低
- 别把 sessionId 暴露到 URL，只在 header 或 body 里传
