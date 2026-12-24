import type { Emit, Message, Model } from './model.js';
import { tools } from './tools.js';

const maxTurns = 4;
const byName = new Map(tools.map((tool) => [tool.schema.function.name, tool]));

export function createSession(complete: Model) {
  return async (input: string, emit: Emit) => {
    const messages: Message[] = [{ role: 'user', content: input }];
    for (let turn = 0; turn < maxTurns; turn++) {
      const reply = await complete(messages);
      if (!reply.tool_calls?.length) return reply.content ?? '模型未返回文字';

      // 先保留整条请求，再逐个补齐同一轮的工具结果。
      messages.push(reply);
      for (const call of reply.tool_calls) {
        const { name, arguments: args } = call.function;
        emit('action', `${name} · ${call.id}`, args);
        let content: string;
        try {
          const tool = byName.get(name);
          if (!tool) throw new Error(`未注册的工具：${name}`);
          content = tool.run(args);
        } catch (error) {
          content = `调用失败：${error instanceof Error ? error.message : String(error)}`;
        }
        emit('observation', `结果 · ${call.id}`, content);
        messages.push({ role: 'tool', tool_call_id: call.id, content });
      }
    }
    emit('guard', '停止调用', `最多请求模型 ${maxTurns} 次`);
    return '达到轮次上限，未获得最终回复。';
  };
}
