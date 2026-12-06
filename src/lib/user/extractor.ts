import type { Message } from "../../types/message";
import type { UserProfile } from "../../types/user";

const AUDIENCE_RULES: { value: string; words: string[] }[] = [
  { value: "亲子", words: ["孩子", "宝宝", "带娃", "娃", "小孩", "亲子", "儿童"] },
  { value: "情侣", words: ["情侣", "约会", "男朋友", "女朋友", "二人世界", "对象"] },
  { value: "摄影", words: ["摄影", "拍照", "出片", "机位", "镜头", "拍花"] },
  { value: "老人", words: ["老人", "父母", "爸妈", "长辈", "爷爷", "奶奶", "外公", "外婆"] },
  { value: "学生", words: ["学生", "穷游", "宿舍", "毕业旅行", "同学"] },
];

const INTEREST_RULES: { value: string; words: string[] }[] = [
  { value: "荷花", words: ["荷花", "赏荷", "荷香", "莲花"] },
  { value: "摄影", words: ["摄影", "拍照", "出片", "机位", "日落", "日出"] },
  { value: "红色旅游", words: ["红色", "铁道游击队", "纪念园", "抗战", "历史"] },
  { value: "大运河", words: ["运河", "大运河"] },
  { value: "美食", words: ["美食", "吃", "鱼宴", "大闸蟹", "荷香饭", "鱼丸", "湖鲜"] },
  { value: "亲子", words: ["亲子", "带孩子", "带娃", "小朋友"] },
  { value: "露营", words: ["露营", "帐篷", "营地"] },
  { value: "住宿", words: ["住宿", "住哪", "酒店", "民宿", "渔家乐", "湖景房"] },
  { value: "交通", words: ["交通", "高铁", "自驾", "大巴", "怎么去", "码头", "轮渡"] },
  { value: "省钱", words: ["省钱", "穷游", "便宜", "学生党", "不贵"] },
  { value: "避坑", words: ["避坑", "套路", "被骗", "宰客"] },
];

/** 从用户消息中按规则抽取偏好（不调用 LLM） */
export function extractPreferences(messages: Message[]): Partial<UserProfile> {
  const userTexts = messages
    .filter((message) => message.role === "user")
    .slice(-8)
    .map((message) => message.content);

  if (userTexts.length === 0) return {};

  // 新消息优先判断预算，命中即止
  const audience = new Set<string>();
  const interests = new Set<string>();

  for (const text of userTexts) {
    for (const rule of AUDIENCE_RULES) {
      if (rule.words.some((word) => text.includes(word))) audience.add(rule.value);
    }
    for (const rule of INTEREST_RULES) {
      if (rule.words.some((word) => text.includes(word))) interests.add(rule.value);
    }
  }

  const result: Partial<UserProfile> = {};
  if (audience.size > 0) result.audience = Array.from(audience);
  if (interests.size > 0) result.interests = Array.from(interests);

  const budget = detectBudget(userTexts);
  if (budget) result.budget = budget;

  const duration = detectDuration(userTexts);
  if (duration) result.duration = duration;

  return result;
}

function detectBudget(texts: string[]): string | undefined {
  for (const text of [...texts].reverse()) {
    const numeric = [...text.matchAll(/(\d{2,5})\s*(?:元|块|rmb|￥)/gi)];
    if (numeric.length > 0) {
      const amount = Number(numeric[numeric.length - 1][1]);
      if (Number.isFinite(amount) && amount > 0) {
        if (amount < 300) return "低";
        if (amount <= 800) return "中";
        return "高";
      }
    }
    if (/穷游|省钱|学生党/.test(text)) return "低";
    if (/高端|豪华|不差钱|预算充足/.test(text)) return "高";
  }
  return undefined;
}

function detectDuration(texts: string[]): string | undefined {
  for (const text of [...texts].reverse()) {
    if (/半天/.test(text)) return "半天";
    if (/三天|3\s*天|三日/.test(text)) return "3天";
    if (/两天|2\s*天|两日|周末/.test(text)) return "2天3晚";
    if (/一天|1\s*天|一日|当天来回/.test(text)) return "1天";
  }
  return undefined;
}
