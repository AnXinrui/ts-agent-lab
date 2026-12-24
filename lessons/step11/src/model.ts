export type Message = { role: 'system' | 'user' | 'assistant'; content: string };
export type Model = (messages: readonly Message[], signal?: AbortSignal) => Promise<string>;
export type Emit = (kind: 'guard' | 'thought' | 'action' | 'observation', label: string, detail: string) => void;

export type ModelConfig = {
  baseUrl: string;
  apiKey: string;
  model: string;
  authHeader?: string;
  authPrefix?: string;
};

export function openModel(config: ModelConfig): Model {
  const base = config.baseUrl.replace(/\/+$/, '');
  const url = base.endsWith('/chat/completions') ? base : `${base}/chat/completions`;
  const headers = {
    'Content-Type': 'application/json',
    [config.authHeader || 'Authorization']: (config.authPrefix ?? 'Bearer ') + config.apiKey,
  };

  return async (messages, signal) => {
    const timeout = AbortSignal.timeout(90_000);
    const response = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify({ model: config.model, messages }),
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    });
    if (!response.ok) {
      throw new Error(`模型请求失败：HTTP ${response.status} ${response.statusText}`);
    }
    const data = await response.json();
    const text: unknown = data?.choices?.[0]?.message?.content;
    if (typeof text !== 'string') {
      throw new Error('模型没有返回文本，请检查接口的 choices[0].message.content');
    }
    return text;
  };
}
