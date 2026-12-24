import { safeParseJson } from '../core/json.js';
import { createTraceCollector, type Agent, type ChatModel, type Message } from '../core/types.js';

type GuardConfig = {
  readonly maxSteps: number;
  readonly maxDuplicateCalls: number;
  readonly timeoutMs: number;
};

type LoopDecision =
  | { readonly thought: string; readonly final: string }
  | { readonly thought: string; readonly action: string; readonly actionInput?: string };

const DEFAULT_GUARD: GuardConfig = {
  maxSteps: 4,
  maxDuplicateCalls: 2,
  timeoutMs: 15_000,
};

function executeMonitoredTool(action: string, input: string): string {
  if (action === 'health_check') {
    return `服务 ${input || 'default'} 状态 UP，P99 延迟 42ms，错误率 0.01%。`;
  }
  if (action === 'unstable_api') {
    return 'ERROR: 上游 503 Service Unavailable（暂时不可用）';
  }
  return `未知工具: ${action}`;
}

/**
 * Step 11 · Loop 运行时守卫（最大步数 + 重复调用熔断 + 超时控制 + 降级兜底）
 */
export function createLoopGuardAgent(model: ChatModel, guard: GuardConfig = DEFAULT_GUARD): Agent {
  return {
    id: 'step11',
    title: 'Loop 守卫（熔断与兜底）',

    async chat(input: string) {
      const trace = createTraceCollector();
      const startedAt = Date.now();
      const callCounts = new Map<string, number>();

      trace.push(
        'guard',
        '启动运行时守卫',
        `maxSteps=${guard.maxSteps}｜重复熔断阈值=${guard.maxDuplicateCalls}｜超时=${guard.timeoutMs}ms`
      );

      const messages: Message[] = [
        {
          role: 'system',
          content:
            '可用工具：health_check(service), unstable_api(payload)。只返回 JSON：{"thought":"...","action":"...","actionInput":"..."} 或 {"thought":"...","final":"..."}',
        },
        { role: 'user', content: input },
      ];

      for (let step = 1; step <= guard.maxSteps; step++) {
        if (Date.now() - startedAt > guard.timeoutMs) {
          const msg = `触发超时守卫（超过 ${guard.timeoutMs}ms），安全中止循环并降级回复。`;
          trace.push('guard', '超时熔断', msg);
          return { reply: msg, trace: trace.snapshot() };
        }

        const raw = await model(messages);
        const decision = safeParseJson<LoopDecision>(raw);
        if (!decision) {
          trace.push('final', '直接回复', raw);
          return { reply: raw, trace: trace.snapshot() };
        }

        trace.push('thought', `Thought ${step}`, decision.thought);
        if ('final' in decision) {
          trace.push('final', '正常结束', decision.final);
          return { reply: decision.final, trace: trace.snapshot() };
        }

        const signature = `${decision.action}:${decision.actionInput ?? ''}`;
        const count = (callCounts.get(signature) ?? 0) + 1;
        callCounts.set(signature, count);

        if (count >= guard.maxDuplicateCalls) {
          const msg = `检测到重复死循环（${signature} 已连续调用 ${count} 次），保险丝熔断！已切换降级兜底，避免无休止烧 Token。`;
          trace.push('guard', '重复调用熔断', msg);
          return { reply: msg, trace: trace.snapshot() };
        }

        trace.push('action', `Action ${step}`, `${decision.action}(${decision.actionInput ?? ''})`);
        const obs = executeMonitoredTool(decision.action, decision.actionInput ?? '');
        trace.push('observation', `Observation ${step}`, obs);

        messages.push(
          { role: 'assistant', content: raw },
          { role: 'user', content: `Observation: ${obs}` }
        );
      }

      const fallback = `触发最大步数保险丝（${guard.maxSteps} 步），已安全终止并输出降级结果。`;
      trace.push('guard', '步数熔断', fallback);
      return { reply: fallback, trace: trace.snapshot() };
    },

    reset() {},
  };
}
