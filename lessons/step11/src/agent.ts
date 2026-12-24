import { setTimeout as delay } from 'node:timers/promises';
import type { Emit, Message, Model } from './model.js';

const maxSteps = 4;
const timeoutMs = 15_000;
const demoTimeoutMs = 500;

type ToolCall = { action: 'health_check' | 'unstable_api'; actionInput: string };
type Decision = { thought: string } & (ToolCall | { final: string });

function readDecision(raw: string): Decision | undefined {
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return undefined;
  }
  if (typeof value !== 'object' || value === null) return;
  if (!('thought' in value) || typeof value.thought !== 'string') return;
  const thought = value.thought;
  if ('final' in value) {
    if ('action' in value || typeof value.final !== 'string' || !value.final.trim()) return;
    return { thought, final: value.final };
  }
  if (!('action' in value) || !('actionInput' in value)) return;
  const { action, actionInput } = value;
  if (action !== 'health_check' && action !== 'unstable_api') return;
  if (typeof actionInput !== 'string' || !actionInput.trim()) return;
  return { thought, action, actionInput: actionInput.trim() };
}

async function runTool(call: ToolCall, signal: AbortSignal): Promise<string> {
  signal.throwIfAborted();
  if (call.action === 'health_check') {
    return `服务 ${call.actionInput} 状态 UP，P99 延迟 42ms，错误率 0.01%。`;
  }
  if (call.actionInput === 'slow') await delay(30_000, undefined, { signal });
  return 'ERROR: 上游 503 Service Unavailable';
}

export function createSession(complete: Model) {
  return async (input: string, emit: Emit): Promise<string> => {
    const budget = /^演示(模型|工具)超时$/.test(input) ? demoTimeoutMs : timeoutMs;
    const signal = AbortSignal.timeout(budget);
    const seen = new Set<string>();
    const messages: Message[] = [
      {
        role: 'system',
        content: '本地模拟工具：health_check(service)、unstable_api(payload)。thought 写一句操作说明。'
          + '只返回 JSON：{"thought":"说明","action":"工具名","actionInput":"参数"}'
          + ' 或 {"thought":"说明","final":"答复"}。根据 Observation 收尾。',
      },
      { role: 'user', content: input },
    ];
    emit('guard', '启动守卫', `最多 ${maxSteps} 步，同一调用只执行一次，总时限 ${budget}ms。`);

    try {
      for (let step = 1; step <= maxSteps; step++) {
        signal.throwIfAborted();
        const raw = await complete(messages, signal);
        signal.throwIfAborted();
        const decision = readDecision(raw);
        if (!decision) {
          emit('guard', '无效决策', '模型格式、工具名或参数不符合约定。');
          return '本轮未执行工具，请检查模型输出格式。';
        }
        emit('thought', `第 ${step} 步`, decision.thought);
        if ('final' in decision) return decision.final;

        const signature = `${decision.action}:${decision.actionInput}`;
        if (seen.has(signature)) {
          emit('guard', '重复调用熔断', `拦截 ${signature}`);
          return '相同工具和参数已经用过，已停止重试，请先确认上游状态。';
        }
        seen.add(signature);
        emit('action', `调用 ${decision.action}`, decision.actionInput);
        const result = await runTool(decision, signal);
        signal.throwIfAborted();
        emit('observation', `第 ${step} 步结果`, result);
        messages.push(
          { role: 'assistant', content: raw },
          { role: 'user', content: `Observation: ${result}` },
        );
      }
    } catch (error) {
      if (!signal.aborted) throw error;
      emit('guard', '超时熔断', `总时限 ${budget}ms 已到，取消等待。`);
      return '本次请求超时，已停止循环。请稍后重试。';
    }

    emit('guard', '最大步数熔断', `已用完 ${maxSteps} 次模型调用。`);
    return `达到最大步数 ${maxSteps}，模型仍未给出结论。请缩小检查范围。`;
  };
}
