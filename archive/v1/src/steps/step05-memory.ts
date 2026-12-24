import { createTraceCollector, type Agent, type ChatModel, type Message } from '../core/types.js';

const WINDOW_LIMIT = 4; // 保留最近 2 轮（4 条消息），更早的自动压缩进 summary

/**
 * Step 05 · 记忆系统（多轮上下文 + 滑动窗口摘要压缩）
 *
 * 状态直接保存在工厂函数的闭包里，天然私有，无需 `private` 字段。
 */
export function createMemoryAgent(model: ChatModel): Agent {
  let summary = '';
  let history: Message[] = [];

  return {
    id: 'step05',
    title: '记忆系统（窗口 + 压缩）',

    async chat(input: string) {
      const trace = createTraceCollector();

      // 超过窗口上限时，把最旧的一轮压缩合并到长期摘要中
      if (history.length >= WINDOW_LIMIT) {
        const evicted = history.slice(0, 2);
        history = history.slice(2);
        const evictedText = evicted.map((m) => `${m.role}: ${m.content}`).join('\n');

        summary = await model([
          { role: 'system', content: '你是记忆压缩器，请把已有摘要和新增历史压缩历史对话为简短摘要（保留姓名、偏好、关键事实）。' },
          { role: 'user', content: `已有摘要：${summary || '无'}\n新增历史：\n${evictedText}` },
        ]);
        trace.push('memory', '触发记忆压缩', `摘要更新为：${summary}`);
      }

      const contextMessages: Message[] = [
        {
          role: 'system',
          content: summary
            ? `你是一个带长期记忆的助手。历史记忆摘要：${summary}`
            : '你是一个带多轮记忆的助手，请结合上下文回答用户。',
        },
        ...history,
        { role: 'user', content: input },
      ];

      trace.push(
        'memory',
        '组装上下文',
        `长期摘要: ${summary ? '有' : '无'}｜短期窗口消息数: ${history.length}`
      );

      const reply = await model(contextMessages);
      history.push({ role: 'user', content: input }, { role: 'assistant', content: reply });
      trace.push('final', '回复并写入记忆', reply);

      return { reply, trace: trace.snapshot() };
    },

    reset() {
      summary = '';
      history = [];
    },
  };
}
