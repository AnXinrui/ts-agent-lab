import type { Emit, Message, Model } from './model.js';
import { createClient, isObject } from './mcp.js';
import { handleRequest } from './server.js';

type Decision = { final: string } | { tool: string; arguments: Record<string, unknown> };

function parseDecision(raw: string): Decision | undefined {
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return undefined;
  }
  if (!isObject(value)) {
    return undefined;
  }
  if (typeof value.final === 'string' && value.final.trim() && !('tool' in value)) {
    return { final: value.final };
  }
  if (typeof value.tool === 'string' && value.tool.trim() && isObject(value.arguments) && !('final' in value)) {
    return { tool: value.tool, arguments: value.arguments };
  }
  return undefined;
}

export function createSession(complete: Model) {
  const client = createClient(handleRequest);

  return async (input: string, emit: Emit): Promise<string> => {
    let catalog: string;
    try {
      catalog = JSON.stringify(client.listTools());
    } catch (error) {
      emit('guard', '工具发现失败', String(error));
      return '无法读取演示工具目录，已停止。';
    }
    emit('action', 'MCP tools/list（内存传输）', catalog);

    const messages: Message[] = [
      {
        role: 'system',
        content: [
          `仅可查询这些固定演示数据：${catalog}`,
          '只输出 JSON：{"tool":"工具名","arguments":{"参数名":"值"}} 或 {"final":"回答"}。',
          '不要把不支持的目录或查询改成其他值。拿到 Observation 后据此回答，明确是演示数据，不声称访问了外部服务或磁盘。',
        ].join('\n'),
      },
      { role: 'user', content: input },
    ];

    for (let round = 1; round <= 3; round++) {
      const raw = await complete(messages);
      const decision = parseDecision(raw);
      if (!decision) {
        emit('guard', '决策格式错误', '需要工具名和参数对象，或非空的 final。');
        return '模型未返回有效的决策 JSON，已停止。';
      }
      if ('final' in decision) {
        return decision.final;
      }

      emit('action', `MCP tools/call → ${decision.tool}`, JSON.stringify(decision.arguments));
      let text: string;
      try {
        text = client.callTool(decision.tool, decision.arguments);
      } catch (error) {
        emit('guard', '工具调用失败', String(error));
        return `演示工具调用失败：${String(error)}`;
      }
      emit('observation', '演示服务端返回', text);
      messages.push(
        { role: 'assistant', content: raw },
        { role: 'user', content: `Observation: ${text}` },
      );
    }
    emit('guard', '轮次上限', '连续 3 轮没有收到 final。');
    return '已达到 MCP 演示的 3 轮上限。';
  };
}
