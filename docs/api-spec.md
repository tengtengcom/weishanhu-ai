# 微山湖 AI 攻略站 — API 规范

## 概览

| Endpoint | Method | 功能 | 鉴权 |
|---|---|---|---|
| /api/chat | POST | AI 问答（RAG） | 无（限流） |
| /api/track | POST | 事件上报 | 无 |

## POST /api/chat

### Request

```json
{
  "messages": [
    { "role": "user", "content": "带 3 岁孩子玩几天合适？" }
  ],
  "profile": {
    "audience": ["亲子"],
    "budget": "中",
    "duration": "1天",
    "interests": ["荷花"]
  }
}
```

### Response (200)

```json
{
  "content": "带 3 岁孩子建议玩 1 天，推荐湿地公园 + 微山岛。详细看这里 [1]。",
  "citations": [
    { "postSlug": "weishan-island-family", "sectionTitle": "带孩子怎么玩", "score": 0.87 }
  ]
}
```

### Response (429)

```json
{ "error": "rate_limited", "message": "请稍后再试" }
```

## POST /api/track

### Request

```json
{
  "event": "cta_click",
  "meta": { "postSlug": "weishan-dao-2day", "ctaUrl": "https://example.com/weishan-cps" }
}
```

### Response (200)

```json
{ "ok": true }
```

## 关键约束

- 所有接口 JSON over HTTPS
- CORS：同源（生产 Vercel 域名）
- 限流：/api/chat 每 IP 每 10 秒 1 次
- 错误格式统一：`{ "error": "<code>", "message": "<string>" }`

## 与小程序（后续）兼容

- 小程序复用 /api/chat 和 /api/track
- 需在微信后台配置 request 合法域名
- 小程序端用户档案用 wx.setStorageSync 替代 localStorage
