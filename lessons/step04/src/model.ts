import { tools } from './tools.js';

type Call = {
  id: string;
  type: 'function';
  function: { name: string; arguments: string };
};
type Assistant = { role: 'assistant'; content: string | null; tool_calls?: Call[] };
export type Message = Assistant | { role: 'user'; content: string } |
  { role: 'tool'; tool_call_id: string; content: string };
export type Model = (messages: readonly Message[]) => Promise<Assistant>;
export type Emit = (kind: 'action' | 'observation' | 'guard', label: string, detail: string) => void;
export type ModelConfig = {
  baseUrl: string;
  apiKey: string;
  model: string;
  authHeader?: string;
  authPrefix?: string;
};

function parseCall(raw: unknown): Call {
  if (raw && typeof raw === 'object' && 'id' in raw && typeof raw.id === 'string' && raw.id &&
      'type' in raw && raw.type === 'function' && 'function' in raw) {
    const fn = raw.function;
    if (fn && typeof fn === 'object' && 'name' in fn && typeof fn.name === 'string' &&
        'arguments' in fn && typeof fn.arguments === 'string') {
      return { id: raw.id, type: 'function', function: { name: fn.name, arguments: fn.arguments } };
    }
  }
  throw new Error('工具请求缺少调用 ID、函数名或参数字符串');
}

export function openModel(config: ModelConfig): Model {
  const base = config.baseUrl.replace(/\/+$/, '');
  const url = base.endsWith('/chat/completions') ? base : `${base}/chat/completions`;
  const schemas = tools.map((tool) => tool.schema);
  return async (messages) => {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        [config.authHeader || 'Authorization']: (config.authPrefix ?? 'Bearer ') + config.apiKey,
      },
      body: JSON.stringify({ model: config.model, messages, tools: schemas }),
      signal: AbortSignal.timeout(90_000),
    });
    if (!response.ok) throw new Error(`模型请求失败：HTTP ${response.status}`);
    const data = await response.json();
    const message = data?.choices?.[0]?.message;
    const calls: unknown = message?.tool_calls ?? [];
    if (!Array.isArray(calls)) throw new Error('tool_calls 应为数组');
    const content = typeof message?.content === 'string' ? message.content : null;
    if (!calls.length && !content) throw new Error('模型没有返回工具调用或文字');
    return { role: 'assistant', content, tool_calls: calls.map(parseCall) };
  };
}
