import { createTraceCollector, type Agent, type ChatModel } from '../core/types.js';

/**
 * Step 01 · 对话智能体（最小 MVP）
 *
 * 重点：在 TypeScript 里不需要写 `class ChatAgent extends BaseAgent`，
 * 一个纯函数工厂直接返回一个满足 `Agent` 类型契约的对象即可。
 */
export function createChatAgent(model: ChatModel): Agent {
  return {
    id: 'step01',
    title: '对话智能体（最小 MVP）',

    async chat(input: string) {
      const trace = createTraceCollector();
      trace.push('thought', '直连模型', '无策略、无工具、无记忆，直接透传用户消息');

      const reply = await model([{ role: 'user', content: input }]);
      trace.push('final', '模型回复', reply);

      return { reply, trace: trace.snapshot() };
    },

    reset() {
      // 无状态，无需清理
    },
  };
}
