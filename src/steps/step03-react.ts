import { safeParseJson } from '../core/json.js';
import { createTraceCollector, type Agent, type ChatModel, type Message } from '../core/types.js';

type ReActStep =
  | { readonly thought: string; readonly final: string }
  | { readonly thought: string; readonly action: string; readonly actionInput?: string };

const MAX_STEPS = 5;

const SYSTEM_PROMPT = `你是一个使用 ReAct 模式的智能体，每轮只输出一个 JSON 对象，格式二选一：
1. 调用工具：{"thought": "思考过程", "action": "工具名", "actionInput": "参数"}
2. 给出答案：{"thought": "思考过程", "final": "最终回答"}
可用工具：
- get_weather(city): 查询城市天气
- calculator(expression): 计算四则运算，例如 128*36
- get_time(): 获取当前时间`;

const WEATHER_DB: Record<string, string> = {
  北京: '晴，26℃',
  上海: '多云，28℃',
  广州: '雷阵雨，31℃',
  深圳: '阵雨，30℃',
  杭州: '晴，27℃',
  成都: '阴，22℃',
};

function runSimpleTool(action: string, rawInput: string): string {
  switch (action) {
    case 'get_weather': {
      const city = rawInput.trim();
      return WEATHER_DB[city] ?? `未收录城市「${city}」的天气`;
    }
    case 'calculator': {
      const m = rawInput.match(/^\s*(\d+(?:\.\d+)?)\s*([+\-*/])\s*(\d+(?:\.\d+)?)\s*$/);
      if (!m) return `无法解析算式: ${rawInput}`;
      const a = Number(m[1]);
      const op = m[2];
      const b = Number(m[3]);
      if (op === '/' && b === 0) return '除数不能为 0';
      const val = op === '+' ? a + b : op === '-' ? a - b : op === '*' ? a * b : a / b;
      return `${rawInput.trim()} = ${val}`;
    }
    case 'get_time':
      return new Date().toLocaleString('zh-CN', { hour12: false });
    default:
      return `未知工具: ${action}`;
  }
}

/**
 * Step 03 · ReAct 循环（Thought → Action → Observation → Final）
 */
export function createReActAgent(model: ChatModel): Agent {
  return {
    id: 'step03',
    title: 'ReAct 循环（边想边做）',

    async chat(input: string) {
      const trace = createTraceCollector();
      const messages: Message[] = [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: input },
      ];

      for (let step = 1; step <= MAX_STEPS; step++) {
        const raw = await model(messages);
        const parsed = safeParseJson<ReActStep>(raw);

        if (!parsed) {
          trace.push('final', '非协议直出', raw);
          return { reply: raw, trace: trace.snapshot() };
        }

        trace.push('thought', `Thought ${step}`, parsed.thought ?? '');

        if ('final' in parsed) {
          trace.push('final', 'Final Answer', parsed.final);
          return { reply: parsed.final, trace: trace.snapshot() };
        }

        const actionInput = parsed.actionInput ?? '';
        trace.push('action', `Action ${step}`, `${parsed.action}(${actionInput})`);

        const observation = runSimpleTool(parsed.action, actionInput);
        trace.push('observation', `Observation ${step}`, observation);

        messages.push(
          { role: 'assistant', content: raw },
          { role: 'user', content: `Observation: ${observation}` }
        );
      }

      const fallback = `已达到最大循环步数 ${MAX_STEPS}，主动终止。`;
      trace.push('guard', '步数上限', fallback);
      return { reply: fallback, trace: trace.snapshot() };
    },

    reset() {},
  };
}
