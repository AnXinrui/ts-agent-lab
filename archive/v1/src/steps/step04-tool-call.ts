import { safeParseJson } from '../core/json.js';
import { createTraceCollector, type Agent, type ChatModel, type Message } from '../core/types.js';

/**
 * 泛型工具定义：把工具的 JSON Schema 描述、参数校验与执行函数绑在一起。
 */
type ToolDefinition<TArgs> = {
  readonly name: string;
  readonly description: string;
  readonly schema: Record<string, string>;
  readonly validate: (raw: unknown) => TArgs;
  readonly execute: (args: TArgs) => string;
};

type ModelDecision =
  | { readonly type: 'tool_call'; readonly thought: string; readonly tool: string; readonly args: unknown }
  | { readonly type: 'final'; readonly thought: string; readonly answer: string };

const ORDERS: Record<string, { status: string; amount: number; eta: string }> = {
  'ORD-1001': { status: '配送中', amount: 129, eta: '今日 19:00 前送达' },
  'ORD-1002': { status: '已签收', amount: 58, eta: '已完成' },
};

const WEATHER: Record<string, number> = {
  北京: 26,
  上海: 28,
  杭州: 27,
  深圳: 30,
};

function defineTool<TArgs>(def: ToolDefinition<TArgs>): ToolDefinition<unknown> {
  return def as ToolDefinition<unknown>;
}

const TOOLS: readonly ToolDefinition<unknown>[] = [
  defineTool<{ a: number; op: '+' | '-' | '*' | '/'; b: number }>({
    name: 'calculate',
    description: '执行四则运算',
    schema: { a: 'number', op: '"+|-|*|/"', b: 'number' },
    validate(raw) {
      const obj = raw as Record<string, unknown>;
      const a = Number(obj?.a);
      const b = Number(obj?.b);
      const op = String(obj?.op);
      if (Number.isNaN(a) || Number.isNaN(b) || !['+', '-', '*', '/'].includes(op)) {
        throw new Error('参数必须是 { a: number, op: +|-|*|/, b: number }');
      }
      return { a, op: op as '+' | '-' | '*' | '/', b };
    },
    execute({ a, op, b }) {
      if (op === '/' && b === 0) throw new Error('除数不能为 0');
      const res = op === '+' ? a + b : op === '-' ? a - b : op === '*' ? a * b : a / b;
      return `${a} ${op} ${b} = ${res}`;
    },
  }),
  defineTool<{ city: string; unit: 'celsius' | 'fahrenheit' }>({
    name: 'query_weather',
    description: '按城市查询实时气温',
    schema: { city: 'string', unit: '"celsius" | "fahrenheit"' },
    validate(raw) {
      const obj = raw as Record<string, unknown>;
      const city = String(obj?.city ?? '').trim();
      const unit = obj?.unit === 'fahrenheit' ? 'fahrenheit' : 'celsius';
      if (!city) throw new Error('缺少 city 参数');
      return { city, unit };
    },
    execute({ city, unit }) {
      const c = WEATHER[city];
      if (c === undefined) return `暂无 ${city} 的天气数据`;
      return unit === 'fahrenheit' ? `${city}: ${Math.round((c * 9) / 5 + 32)}°F` : `${city}: ${c}℃`;
    },
  }),
  defineTool<{ orderId: string }>({
    name: 'lookup_order',
    description: '按订单号查询物流与状态',
    schema: { orderId: 'string (如 ORD-1001)' },
    validate(raw) {
      const obj = raw as Record<string, unknown>;
      const orderId = String(obj?.orderId ?? '').trim().toUpperCase();
      if (!orderId) throw new Error('缺少 orderId');
      return { orderId };
    },
    execute({ orderId }) {
      const info = ORDERS[orderId];
      if (!info) return `未找到订单 ${orderId}`;
      return `订单 ${orderId}｜状态：${info.status}｜金额：¥${info.amount}｜预计：${info.eta}`;
    },
  }),
];

/**
 * Step 04 · 结构化工具调用（Function Calling）
 */
export function createToolCallAgent(model: ChatModel): Agent {
  const toolMap = new Map(TOOLS.map((t) => [t.name, t]));
  const catalog = TOOLS.map((t) => `- ${t.name}(${JSON.stringify(t.schema)}): ${t.description}`).join('\n');
  const systemPrompt = `你可以调用以下结构化工具：\n${catalog}\n\n请只返回 JSON：\n{"type":"tool_call","thought":"...","tool":"工具名","args":{...}}\n或\n{"type":"final","thought":"...","answer":"..."}`;

  return {
    id: 'step04',
    title: '工具调用（类型安全 Schema）',

    async chat(input: string) {
      const trace = createTraceCollector();
      const messages: Message[] = [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: input },
      ];

      for (let round = 1; round <= 4; round++) {
        const raw = await model(messages);
        const decision = safeParseJson<ModelDecision>(raw);
        if (!decision) {
          trace.push('final', '直接回复', raw);
          return { reply: raw, trace: trace.snapshot() };
        }

        trace.push('thought', `决策 ${round}`, decision.thought);
        if (decision.type === 'final') {
          trace.push('final', '最终回答', decision.answer);
          return { reply: decision.answer, trace: trace.snapshot() };
        }

        const tool = toolMap.get(decision.tool);
        trace.push('action', `调用 ${decision.tool}`, JSON.stringify(decision.args));

        let observation: string;
        if (!tool) {
          observation = `工具 ${decision.tool} 未注册`;
        } else {
          try {
            const validArgs = tool.validate(decision.args);
            observation = tool.execute(validArgs);
          } catch (err) {
            observation = `参数校验或执行失败: ${err instanceof Error ? err.message : String(err)}`;
          }
        }

        trace.push('observation', '工具返回', observation);
        messages.push(
          { role: 'assistant', content: raw },
          { role: 'user', content: `Observation: ${observation}` }
        );
      }

      const fallback = '工具调用轮次已达上限。';
      trace.push('guard', '轮次限制', fallback);
      return { reply: fallback, trace: trace.snapshot() };
    },

    reset() {},
  };
}
