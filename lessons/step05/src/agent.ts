import type { Emit, Message, Model } from './model.js';

type Turn = [Message, Message];
const WINDOW_SIZE = 2;

function context(instruction: string, summary: string, turns: readonly Turn[], input: string): Message[] {
  return [
    { role: 'system', content: `${instruction}\n历史摘要：${summary || '无'}` },
    ...turns.flat(),
    { role: 'user', content: input },
  ];
}

export function createSession(complete: Model) {
  let summary = '';
  let history: Turn[] = [];

  return async (input: string, emit: Emit): Promise<string> => {
    let nextSummary = summary;
    let recent = history;
    if (history.length >= WINDOW_SIZE) {
      const oldest = history.slice(0, 1);
      recent = history.slice(1);
      nextSummary = await complete(context(
        '你是记忆压缩器。合并历史摘要和下面这轮对话，保留姓名、偏好和关键事实，以最新信息为准。',
        summary,
        oldest,
        '只输出合并后的简短摘要。',
      ));
      emit('memory', '触发记忆压缩', nextSummary);
    }

    const messages = context('根据历史摘要和最近对话回答，不知道的事实不要猜。', nextSummary, recent, input);
    emit('memory', '组装上下文', `摘要：${nextSummary || '无'}；保留 ${recent.length} 轮原文`);
    const reply = await complete(messages);

    // 两次调用都成功后再更新会话，失败时仍能用原来的历史重试。
    summary = nextSummary;
    history = [...recent, [{ role: 'user', content: input }, { role: 'assistant', content: reply }]];
    return reply;
  };
}
