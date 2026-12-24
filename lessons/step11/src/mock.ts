import { setTimeout as delay } from 'node:timers/promises';
import type { Model } from './model.js';

export const mock: Model = async (messages, signal) => {
  signal?.throwIfAborted();
  const input = messages.find(message => message.role === 'user')?.content ?? '';
  const last = messages.at(-1)?.content ?? '';
  const calls = messages.filter(message => message.role === 'assistant').length;

  if (input === '演示模型超时') await delay(30_000, undefined, { signal });
  if (input === '演示工具超时') {
    return JSON.stringify({ thought: '等待慢接口', action: 'unstable_api', actionInput: 'slow' });
  }
  if (/死循环|重复调用/.test(input)) {
    return JSON.stringify({
      thought: calls === 0 ? '检查不稳定接口' : '请求用相同参数重试',
      action: 'unstable_api',
      actionInput: 'retry-same-payload',
    });
  }
  if (input.includes('最大步数')) {
    return JSON.stringify({
      thought: '继续检查下一台服务',
      action: 'health_check',
      actionInput: `service-${calls + 1}`,
    });
  }
  if (calls > 0) {
    return JSON.stringify({ thought: '已收到健康检查结果', final: last.replace(/^Observation: /, '') });
  }
  const service = input.match(/[\w-]+-service\b/i)?.[0] ?? 'payment-service';
  return JSON.stringify({ thought: '查询服务状态', action: 'health_check', actionInput: service });
};
