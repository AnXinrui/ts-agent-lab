import { isObject } from './mcp.js';

// 每个演示工具只接受一个参数。目录和参数校验共用同一份取值清单。
function tool(name: string, description: string, key: string, values: string[], text: string) {
  const inputSchema = {
    type: 'object',
    properties: { [key]: { type: 'string', enum: values } },
    required: [key],
    additionalProperties: false,
  };
  return { spec: { name, description, inputSchema }, key, values, text };
}

const tools = [
  tool('github.search_repos', '搜索演示仓库', 'query', ['typescript', 'typescript-agent'],
    '演示仓库：ts-agent-lab（TypeScript 教学工程）、llm-proxy-monitor（本机模型调用监控代理）。'),
  tool('docs.read_doc', '查阅团队 TS 规范样本', 'topic', ['ts-style'],
    '演示文档 [ts-style]：推荐使用纯函数工厂、严格类型收窄、小而清晰的模块划分。'),
  tool('fs.list_files', '列出演示目录的文件快照', 'dir', ['src/steps'],
    '演示目录 src/steps：index.ts、step01-chat.ts、step02-prompt.ts、step03-react.ts、'
    + 'step04-tool-call.ts、step05-memory.ts、step06-router.ts、step07-rag.ts、step08-mcp.ts、'
    + 'step09-skill.ts、step10-multi-agent.ts、step11-loop-guard.ts、step12-workflow.ts。'),
];

function failure(id: string | number | null, code: number, message: string) {
  return JSON.stringify({ jsonrpc: '2.0', id, error: { code, message } });
}

export function handleRequest(raw: string): string {
  let request: unknown;
  try {
    request = JSON.parse(raw);
  } catch {
    return failure(null, -32700, '无法解析请求 JSON');
  }
  if (!isObject(request) || request.jsonrpc !== '2.0' || typeof request.method !== 'string') {
    return failure(null, -32600, '无效的 JSON-RPC 请求');
  }
  const { id, method, params } = request;
  if (typeof id !== 'string' && !(typeof id === 'number' && Number.isInteger(id))) {
    return failure(null, -32600, '无效的请求 id');
  }
  if (method === 'tools/list') {
    const result = { tools: tools.map(tool => tool.spec) };
    return JSON.stringify({ jsonrpc: '2.0', id, result });
  }
  if (method !== 'tools/call') {
    return failure(id, -32601, `未知方法：${method}`);
  }
  if (!isObject(params) || typeof params.name !== 'string') {
    return failure(id, -32602, '缺少工具名');
  }
  const match = tools.find(tool => tool.spec.name === params.name);
  if (!match) {
    return failure(id, -32602, `未知工具：${params.name}`);
  }
  const args = params.arguments;
  if (!isObject(args) || Object.keys(args).length !== 1) {
    return failure(id, -32602, `请只传入参数 ${match.key}`);
  }
  const value = args[match.key];
  if (typeof value !== 'string' || !match.values.includes(value)) {
    return failure(id, -32602, `${match.key} 只支持：${match.values.join('、')}`);
  }
  const result = { content: [{ type: 'text', text: match.text }] };
  return JSON.stringify({ jsonrpc: '2.0', id, result });
}
