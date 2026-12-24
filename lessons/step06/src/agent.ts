import type { Emit, Message, Model } from './model.js';

type Intent = 'code' | 'support' | 'general';
type Route = { intent: Intent; reason: string };

const experts: Record<Intent, string> = {
  code: '你是 TypeScript 代码专家。先定位类型冲突，再给最小修改方案；信息不足就索要代码和报错。',
  support: '你是订单售后专家。说明核查步骤和需要的订单信息，不要声称已查询或已退款。',
  general: '你是通用知识顾问。用简明中文回答问题，缺少信息时先追问。',
};

const router = '你是意图路由器。编程选 code，订单售后选 support，其余选 general。'
  + '只返回 JSON，例如 {"intent":"code","reason":"用户在排查类型错误"}。';

function parseRoute(raw: string): Route {
  const json = raw.trim().replace(/^```(?:json)?\s*([\s\S]*?)\s*```$/i, '$1');
  let value: unknown;
  try {
    value = JSON.parse(json);
  } catch {
    return { intent: 'general', reason: '路由不是有效 JSON，兜底到通用顾问' };
  }

  if (typeof value === 'object' && value !== null && 'intent' in value && 'reason' in value) {
    const { intent, reason } = value;
    const known = intent === 'code' || intent === 'support' || intent === 'general';
    if (known && typeof reason === 'string' && reason.trim()) {
      return { intent, reason: reason.trim() };
    }
  }
  return { intent: 'general', reason: '意图或理由无效，兜底到通用顾问' };
}

function context(prompt: string, input: string): Message[] {
  return [
    { role: 'system', content: prompt },
    { role: 'user', content: input },
  ];
}

export function createSession(complete: Model) {
  return async (input: string, emit: Emit): Promise<string> => {
    const raw = await complete(context(router, input));
    const { intent, reason } = parseRoute(raw);
    emit('route', `命中路由 → ${intent}`, reason);
    return complete(context(experts[intent], input));
  };
}
