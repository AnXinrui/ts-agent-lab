export function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

type Tool = { name: string; description: string; inputSchema: Record<string, unknown> };

function isTool(value: unknown): value is Tool {
  if (!isObject(value) || typeof value.name !== 'string' || !value.name.trim()
    || typeof value.description !== 'string' || !isObject(value.inputSchema)) {
    return false;
  }
  const schema = value.inputSchema;
  return schema.type === 'object' && isObject(schema.properties)
    && Array.isArray(schema.required) && schema.required.every(key => typeof key === 'string');
}

// 传输层只收发 JSON 字符串，不共享服务端的工具对象。
export function createClient(send: (request: string) => string) {
  let nextId = 1;

  function request(method: string, params: Record<string, unknown>): unknown {
    const id = nextId++;
    const raw = send(JSON.stringify({ jsonrpc: '2.0', id, method, params }));
    const reply: unknown = JSON.parse(raw);
    if (!isObject(reply) || reply.jsonrpc !== '2.0' || reply.id !== id
      || ('result' in reply) === ('error' in reply)) {
      throw new Error(`无效的 JSON-RPC 响应，期望 id=${id}`);
    }
    if ('error' in reply) {
      const error = reply.error;
      if (!isObject(error) || !Number.isInteger(error.code) || typeof error.message !== 'string') {
        throw new Error('无效的 JSON-RPC 错误对象');
      }
      throw new Error(`${error.code}: ${error.message}`);
    }
    return reply.result;
  }

  function listTools(): Tool[] {
    const result = request('tools/list', {});
    if (!isObject(result) || !Array.isArray(result.tools) || !result.tools.every(isTool)) {
      throw new Error('tools/list 返回的工具目录格式不正确');
    }
    return result.tools;
  }

  function callTool(name: string, args: Record<string, unknown>) {
    const result = request('tools/call', { name, arguments: args });
    if (!isObject(result) || !Array.isArray(result.content) || !result.content.length
      || ('isError' in result && typeof result.isError !== 'boolean')) {
      throw new Error('tools/call 返回的结果格式不正确');
    }
    const text = result.content.map((block: unknown) => {
      if (!isObject(block) || block.type !== 'text' || typeof block.text !== 'string' || !block.text.trim()) {
        throw new Error('本课只接收非空文本结果');
      }
      return block.text;
    }).join('\n');
    if (result.isError) {
      throw new Error(text);
    }
    return text;
  }

  return { listTools, callTool };
}
