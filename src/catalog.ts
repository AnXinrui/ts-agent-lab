import type { LlmConfig } from './llm/env.js';
import { startSession as step01 } from '../lessons/step01/src/main.js';
import { startSession as step02 } from '../lessons/step02/src/main.js';
import { startSession as step03 } from '../lessons/step03/src/main.js';
import { startSession as step04 } from '../lessons/step04/src/main.js';
import { startSession as step05 } from '../lessons/step05/src/main.js';
import { startSession as step06 } from '../lessons/step06/src/main.js';
import { startSession as step07 } from '../lessons/step07/src/main.js';
import { startSession as step08 } from '../lessons/step08/src/main.js';
import { startSession as step09 } from '../lessons/step09/src/main.js';
import { startSession as step10 } from '../lessons/step10/src/main.js';
import { startSession as step11 } from '../lessons/step11/src/main.js';
import { startSession as step12 } from '../lessons/step12/src/main.js';

export const STEPS = [
  {
    id: 'step01',
    stepNumber: '01',
    group: '基础内核',
    title: '对话智能体',
    subtitle: '从一条消息开始，接通第一个模型',
    samples: ['你好，介绍一下你自己', '用一句话解释什么是 AI Agent'],
    start: step01,
  },
  {
    id: 'step02',
    stepNumber: '02',
    group: '基础内核',
    title: '提示词工程',
    subtitle: '角色 + 规则 + 输出格式三层 System Prompt',
    samples: ['interface 和 type 应该怎么选？', '为什么函数式风格更契合 TS？'],
    start: step02,
  },
  {
    id: 'step03',
    stepNumber: '03',
    group: '基础内核',
    title: 'ReAct 循环',
    subtitle: '决定动作、执行工具、把结果交回模型',
    samples: ['北京天气怎么样？', '帮我算一下 128 * 36', '现在几点了？'],
    start: step03,
  },
  {
    id: 'step04',
    stepNumber: '04',
    group: '基础内核',
    title: '工具调用',
    subtitle: '原生 tool_calls、参数校验和调用 ID 配对',
    samples: ['帮我查一下订单 ORD-1001 的状态', '计算 25 * 16', '上海现在多少度？'],
    start: step04,
  },
  {
    id: 'step05',
    stepNumber: '05',
    group: '记忆与路由',
    title: '记忆系统',
    subtitle: '闭包保存多轮窗口 + 超限自动摘要压缩',
    samples: ['你好，我叫阿瑞，我喜欢简洁的代码', '帮我记住我平时主要写 TypeScript', '你还记得我叫什么吗？'],
    start: step05,
  },
  {
    id: 'step06',
    stepNumber: '06',
    group: '记忆与路由',
    title: '意图路由',
    subtitle: '先识别意图，再分发给专属领域专家',
    samples: ['帮我看下这段 TypeScript 类型报错怎么修', '我的订单申请退款一直没到账', '咖啡为什么能提神？'],
    start: step06,
  },
  {
    id: 'step07',
    stepNumber: '07',
    group: '知识与扩展',
    title: 'RAG 检索增强',
    subtitle: '从本地文档中挑出最相关的片段并引用',
    samples: ['加班打车和差旅住宿怎么报销？', '线上发布出故障怎么回滚？', 'RAG 为什么能减少幻觉？'],
    start: step07,
  },
  {
    id: 'step08',
    stepNumber: '08',
    group: '知识与扩展',
    title: 'MCP 协议',
    subtitle: '通过 tools/list 发现工具，用 tools/call 执行',
    samples: ['帮我搜索 github 上的 typescript 仓库', '查一下团队 TS 规范文档', '列出 src/steps 目录下有哪些文件'],
    start: step08,
  },
  {
    id: 'step09',
    stepNumber: '09',
    group: '知识与扩展',
    title: 'Skills 技能编排',
    subtitle: '先看目录，命中后再读 SKILL.md',
    samples: ['帮我做一下这条 SQL 的性能审查', '帮我整理本周研发周报', '对这个 TS PR 做一次 code review'],
    start: step09,
  },
  {
    id: 'step10',
    stepNumber: '10',
    group: '协作与生产化',
    title: '多智能体协作',
    subtitle: 'Planner 规划 → Executor 初稿 → Reviewer 审查',
    samples: ['设计一个本机 API 调用监控代理方案', '制定新人的 TypeScript 一周上手计划'],
    start: step10,
  },
  {
    id: 'step11',
    stepNumber: '11',
    group: '协作与生产化',
    title: 'Loop 运行时守卫',
    subtitle: '最大步数、超时与重复调用熔断保险丝',
    samples: ['检查 payment-service 健康状态', '触发死循环测试一下熔断保护'],
    start: step11,
  },
  {
    id: 'step12',
    stepNumber: '12',
    group: '协作与生产化',
    title: '工作流状态机',
    subtitle: '显式节点与条件边，高风险操作自动拦截',
    samples: ['查询本周接口调用统计', '删除生产环境全部历史订单数据'],
    start: step12,
  },
];

export type Step = (typeof STEPS)[number];

export function findStep(id: string) {
  return STEPS.find((step) => step.id === id);
}

export type TraceEntry = { kind: string; label: string; detail: string };

export function startLesson(step: Step, config: LlmConfig) {
  const chat = step.start(config);
  return async (input: string) => {
    const trace: TraceEntry[] = [];
    const reply = await chat(input, (kind: string, label: string, detail: string) => {
      trace.push({ kind, label, detail });
    });
    trace.push({ kind: 'final', label: '最终回复', detail: reply });
    return { reply, trace };
  };
}
