import type { ChatModel, Message } from '../core/types.js';
import type { LlmConfig } from './env.js';

type OpenAiResponse = {
  choices?: Array<{
    message?: {
      content?: string | null;
    };
  }>;
};

/**
 * 返回一个符合 ChatModel 签名的闭包函数。
 * 相比 Java 的 `class OpenAiChatModel implements ChatModel`，没有样板字段声明。
 */
export function createOpenAiModel(config: LlmConfig): ChatModel {
  const endpoint = config.baseUrl.endsWith('/chat/completions')
    ? config.baseUrl
    : `${config.baseUrl}/chat/completions`;

  return async (messages: readonly Message[]): Promise<string> => {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (config.apiKey && config.authHeader) {
      headers[config.authHeader] = `${config.authPrefix}${config.apiKey}`;
    }

    const res = await fetch(endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model: config.model,
        messages,
        temperature: 0.3,
      }),
      signal: AbortSignal.timeout(90_000),
    });

    if (!res.ok) {
      const text = await res.text().catch(() => '');
      throw new Error(`模型请求失败 HTTP ${res.status}: ${text.slice(0, 240)}`);
    }

    const data = (await res.json()) as OpenAiResponse;
    const content = data.choices?.[0]?.message?.content;
    if (typeof content !== 'string') {
      throw new Error('模型返回格式缺少 choices[0].message.content');
    }
    return content;
  };
}
