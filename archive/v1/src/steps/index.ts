import type { StepDescriptor } from '../core/types.js';
import { createChatAgent } from './step01-chat.js';
import { createPromptAgent } from './step02-prompt.js';
import { createReActAgent } from './step03-react.js';
import { createToolCallAgent } from './step04-tool-call.js';
import { createMemoryAgent } from './step05-memory.js';
import { createRouterAgent } from './step06-router.js';
import { createRagAgent } from './step07-rag.js';
import { createMcpAgent } from './step08-mcp.js';
import { createSkillAgent } from './step09-skill.js';
import { createMultiAgent } from './step10-multi-agent.js';
import { createLoopGuardAgent } from './step11-loop-guard.js';
import { createWorkflowAgent } from './step12-workflow.js';

export const STEPS: readonly StepDescriptor[] = [
  {
    id: 'step01',
    stepNumber: '01',
    group: '基础内核',
    title: '对话智能体',
    subtitle: '最小 MVP：一个函数契约接通大模型',
    samples: ['你好，介绍一下你自己', '用一句话解释什么是 AI Agent'],
    docFile: 'docs/step01.md',
    sourceFile: 'src/steps/step01-chat.ts',
    create: createChatAgent,
  },
  {
    id: 'step02',
    stepNumber: '02',
    group: '基础内核',
    title: '提示词工程',
    subtitle: '角色 + 规则 + 输出格式三层 System Prompt',
    samples: ['interface 和 type 应该怎么选？', '为什么函数式风格更契合 TS？'],
    docFile: 'docs/step02.md',
    sourceFile: 'src/steps/step02-prompt.ts',
    create: createPromptAgent,
  },
  {
    id: 'step03',
    stepNumber: '03',
    group: '基础内核',
    title: 'ReAct 循环',
    subtitle: 'Thought → Action → Observation → Final',
    samples: ['北京天气怎么样？', '帮我算一下 128 * 36', '现在几点了？'],
    docFile: 'docs/step03.md',
    sourceFile: 'src/steps/step03-react.ts',
    create: createReActAgent,
  },
  {
    id: 'step04',
    stepNumber: '04',
    group: '基础内核',
    title: '工具调用',
    subtitle: '泛型 ToolDefinition + 参数校验 Schema',
    samples: ['帮我查一下订单 ORD-1001 的状态', '计算 25 * 16', '上海现在多少度？'],
    docFile: 'docs/step04.md',
    sourceFile: 'src/steps/step04-tool-call.ts',
    create: createToolCallAgent,
  },
  {
    id: 'step05',
    stepNumber: '05',
    group: '记忆与路由',
    title: '记忆系统',
    subtitle: '闭包保存多轮窗口 + 超限自动摘要压缩',
    samples: ['你好，我叫阿瑞，我喜欢简洁的代码', '帮我记住我平时主要写 TypeScript', '你还记得我叫什么吗？'],
    docFile: 'docs/step05.md',
    sourceFile: 'src/steps/step05-memory.ts',
    create: createMemoryAgent,
  },
  {
    id: 'step06',
    stepNumber: '06',
    group: '记忆与路由',
    title: '意图路由',
    subtitle: '先识别意图，再分发给专属领域专家',
    samples: ['帮我看下这段 TypeScript 类型报错怎么修', '我的订单申请退款一直没到账', '咖啡为什么能提神？'],
    docFile: 'docs/step06.md',
    sourceFile: 'src/steps/step06-router.ts',
    create: createRouterAgent,
  },
  {
    id: 'step07',
    stepNumber: '07',
    group: '知识与扩展',
    title: 'RAG 检索增强',
    subtitle: '知识库召回 Top-K 片段，有据可依防幻觉',
    samples: ['加班打车和差旅住宿怎么报销？', '线上发布出故障怎么回滚？', 'RAG 为什么能减少幻觉？'],
    docFile: 'docs/step07.md',
    sourceFile: 'src/steps/step07-rag.ts',
    create: createRagAgent,
  },
  {
    id: 'step08',
    stepNumber: '08',
    group: '知识与扩展',
    title: 'MCP 协议',
    subtitle: '通过 tools/list 发现并统一调用外部能力',
    samples: ['帮我搜索 github 上的 typescript 仓库', '查一下团队 TS 规范文档', '列出 src/steps 目录下有哪些文件'],
    docFile: 'docs/step08.md',
    sourceFile: 'src/steps/step08-mcp.ts',
    create: createMcpAgent,
  },
  {
    id: 'step09',
    stepNumber: '09',
    group: '知识与扩展',
    title: 'Skills 技能编排',
    subtitle: 'L0 目录按需路由，L1 完整规范按需注入',
    samples: ['帮我做一下这条 SQL 的性能审查', '帮我整理本周研发周报', '对这个 TS PR 做一次 code review'],
    docFile: 'docs/step09.md',
    sourceFile: 'src/steps/step09-skill.ts',
    create: createSkillAgent,
  },
  {
    id: 'step10',
    stepNumber: '10',
    group: '协作与生产化',
    title: '多智能体协作',
    subtitle: 'Planner 规划 → Executor 初稿 → Reviewer 审查',
    samples: ['设计一个本机 API 调用监控代理方案', '制定新人的 TypeScript 一周上手计划'],
    docFile: 'docs/step10.md',
    sourceFile: 'src/steps/step10-multi-agent.ts',
    create: createMultiAgent,
  },
  {
    id: 'step11',
    stepNumber: '11',
    group: '协作与生产化',
    title: 'Loop 运行时守卫',
    subtitle: '最大步数、超时与重复调用熔断保险丝',
    samples: ['检查 payment-service 健康状态', '触发死循环测试一下熔断保护'],
    docFile: 'docs/step11.md',
    sourceFile: 'src/steps/step11-loop-guard.ts',
    create: createLoopGuardAgent,
  },
  {
    id: 'step12',
    stepNumber: '12',
    group: '协作与生产化',
    title: '工作流状态机',
    subtitle: '显式节点与条件边，高风险操作自动拦截',
    samples: ['查询本周接口调用统计', '删除生产环境全部历史订单数据'],
    docFile: 'docs/step12.md',
    sourceFile: 'src/steps/step12-workflow.ts',
    create: createWorkflowAgent,
  },
];

export function findStep(id: string): StepDescriptor | undefined {
  return STEPS.find((s) => s.id === id);
}
