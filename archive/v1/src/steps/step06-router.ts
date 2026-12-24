import { safeParseJson } from '../core/json.js';
import { createTraceCollector, type Agent, type ChatModel } from '../core/types.js';

type Intent = 'code' | 'support' | 'general';

type RouteDecision = {
  readonly intent: Intent;
  readonly reason: string;
};

const EXPERT_PROMPTS: Record<Intent, { readonly label: string; readonly prompt: string }> = {
  code: {
    label: 'TypeScript 代码专家',
    prompt: '你是一名资深 TypeScript 工程师，请直接给出类型安全、简洁可落地的技术方案。',
  },
  support: {
    label: '订单售后专家',
    prompt: '你是一名专业售后客服专家，请礼貌、清晰地协助用户处理订单与售后问题。',
  },
  general: {
    label: '通用知识顾问',
    prompt: '你是一名简洁高效的通用知识顾问，直接准确回答用户问题。',
  },
};

/**
 * Step 06 · 意图路由（先分类，再分发给专属专家）
 */
export function createRouterAgent(model: ChatModel): Agent {
  return {
    id: 'step06',
    title: '意图路由（多专家分发）',

    async chat(input: string) {
      const trace = createTraceCollector();

      const routeRaw = await model([
        {
          role: 'system',
          content:
            '你是意图路由器，只输出 JSON：{"intent":"code|support|general","reason":"分类理由"}。',
        },
        { role: 'user', content: input },
      ]);

      const decision = safeParseJson<RouteDecision>(routeRaw);
      const intent: Intent =
        decision && decision.intent in EXPERT_PROMPTS ? decision.intent : 'general';
      const reason = decision?.reason ?? '默认兜底到通用专家';
      const expert = EXPERT_PROMPTS[intent];

      trace.push('route', `命中路由 → ${intent}`, `${expert.label}（理由：${reason}）`);

      const reply = await model([
        { role: 'system', content: expert.prompt },
        { role: 'user', content: input },
      ]);
      trace.push('final', `${expert.label}回答`, reply);

      return { reply, trace: trace.snapshot() };
    },

    reset() {},
  };
}
