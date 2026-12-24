import { safeParseJson } from '../core/json.js';
import { createTraceCollector, type Agent, type ChatModel, type Message } from '../core/types.js';

type McpToolSpec = {
  readonly name: string;
  readonly description: string;
  readonly inputSchema: Record<string, string>;
};

type McpServer = {
  readonly serverName: string;
  listTools(): readonly McpToolSpec[];
  callTool(name: string, args: Record<string, unknown>): Promise<string>;
};

type McpDecision =
  | { readonly thought: string; readonly tool: string; readonly arguments?: Record<string, unknown> }
  | { readonly thought: string; readonly final: string };

const mockMcpServers: readonly McpServer[] = [
  {
    serverName: 'github',
    listTools: () => [
      {
        name: 'github.search_repos',
        description: '搜索 GitHub 仓库',
        inputSchema: { query: 'string' },
      },
    ],
    async callTool(name, args) {
      if (name === 'github.search_repos') {
        return `搜索 "${String(args.query ?? '')}" 命中 2 个仓库：\n- ts-agent-lab (TypeScript 教学工程)\n- llm-proxy-monitor (本机模型调用监控代理)`;
      }
      throw new Error(`未知工具: ${name}`);
    },
  },
  {
    serverName: 'docs',
    listTools: () => [
      {
        name: 'docs.read_doc',
        description: '读取团队内部规范文档',
        inputSchema: { topic: 'string' },
      },
    ],
    async callTool(name, args) {
      if (name === 'docs.read_doc') {
        return `文档 [${String(args.topic ?? 'ts-style')}]：推荐使用纯函数工厂、严格类型收窄、小而清晰的模块划分。`;
      }
      throw new Error(`未知工具: ${name}`);
    },
  },
  {
    serverName: 'fs',
    listTools: () => [
      {
        name: 'fs.list_files',
        description: '列出受限目录文件清单',
        inputSchema: { dir: 'string' },
      },
    ],
    async callTool(name, args) {
      if (name === 'fs.list_files') {
        return `目录 ${String(args.dir ?? 'src/steps')} 包含：step01-chat.ts ... step12-workflow.ts`;
      }
      throw new Error(`未知工具: ${name}`);
    },
  },
];

/**
 * Step 08 · MCP 协议（工具标准发现 tools/list + 统一调用 tools/call）
 */
export function createMcpAgent(model: ChatModel): Agent {
  return {
    id: 'step08',
    title: 'MCP 协议（工具标准解耦）',

    async chat(input: string) {
      const trace = createTraceCollector();

      // 1. 动态发现所有已挂载 MCP Server 暴露的工具
      const discovered = mockMcpServers.flatMap((server) =>
        server.listTools().map((spec) => ({ server, spec }))
      );
      trace.push(
        'action',
        'MCP tools/list',
        `发现 ${discovered.length} 个标准工具：${discovered.map((d) => d.spec.name).join(', ')}`
      );

      const toolCatalog = discovered
        .map((d) => `- ${d.spec.name}(${JSON.stringify(d.spec.inputSchema)}): ${d.spec.description}`)
        .join('\n');

      const messages: Message[] = [
        {
          role: 'system',
          content: `你是一个 MCP Host，可用工具如下：\n${toolCatalog}\n输出 JSON：{"thought":"...","tool":"工具名","arguments":{...}} 或 {"thought":"...","final":"..."}`,
        },
        { role: 'user', content: input },
      ];

      for (let round = 1; round <= 3; round++) {
        const raw = await model(messages);
        const decision = safeParseJson<McpDecision>(raw);
        if (!decision) {
          trace.push('final', '直接回复', raw);
          return { reply: raw, trace: trace.snapshot() };
        }

        trace.push('thought', `思考 ${round}`, decision.thought);
        if ('final' in decision) {
          trace.push('final', '最终回答', decision.final);
          return { reply: decision.final, trace: trace.snapshot() };
        }

        const matched = discovered.find((d) => d.spec.name === decision.tool);
        trace.push('action', `MCP tools/call → ${decision.tool}`, JSON.stringify(decision.arguments ?? {}));

        const result = matched
          ? await matched.server.callTool(decision.tool, decision.arguments ?? {})
          : `未找到 MCP 工具: ${decision.tool}`;

        trace.push('observation', 'MCP Server 返回', result);
        messages.push(
          { role: 'assistant', content: raw },
          { role: 'user', content: `Observation: ${result}` }
        );
      }

      const fallback = 'MCP 调用达到最大轮次。';
      trace.push('guard', '轮次上限', fallback);
      return { reply: fallback, trace: trace.snapshot() };
    },

    reset() {},
  };
}
