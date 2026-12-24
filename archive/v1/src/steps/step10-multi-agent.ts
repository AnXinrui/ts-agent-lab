import { safeParseJson } from '../core/json.js';
import { createTraceCollector, type Agent, type ChatModel } from '../core/types.js';

type Plan = {
  readonly goal: string;
  readonly steps: readonly string[];
};

/**
 * Step 10 · 多智能体协作（Planner → Executor → Reviewer）
 *
 * 与其让一个巨型 Prompt 身兼数职，不如拆成 3 个职责单一的纯函数角色串联协作。
 */
export function createMultiAgent(model: ChatModel): Agent {
  async function runPlanner(task: string): Promise<Plan> {
    const raw = await model([
      {
        role: 'system',
        content: '你是 Planner（规划师），把需求拆解为 3 个清晰步骤，只输出 JSON：{"goal":"...","steps":["..."]}',
      },
      { role: 'user', content: task },
    ]);
    return (
      safeParseJson<Plan>(raw) ?? {
        goal: task,
        steps: ['明确需求边界', '设计最小方案', '核对验收清单'],
      }
    );
  }

  async function runExecutor(task: string, plan: Plan): Promise<string> {
    return model([
      { role: 'system', content: '你是 Executor（执行工程师），严格按给定规划产出精炼方案初稿。' },
      {
        role: 'user',
        content: `任务：${task}\n规划步骤：\n${plan.steps.map((s, i) => `${i + 1}. ${s}`).join('\n')}`,
      },
    ]);
  }

  async function runReviewer(draft: string): Promise<string> {
    return model([
      { role: 'system', content: '你是 Reviewer（审查专家），指出遗漏并直接输出可交付的定稿。' },
      { role: 'user', content: `请审核以下初稿：\n${draft}` },
    ]);
  }

  return {
    id: 'step10',
    title: '多智能体协作（规划-执行-审查）',

    async chat(input: string) {
      const trace = createTraceCollector();

      const plan = await runPlanner(input);
      trace.push('agent', 'Planner · 拆解规划', plan.steps.map((s, i) => `${i + 1}. ${s}`).join(' → '));

      const draft = await runExecutor(input, plan);
      trace.push('agent', 'Executor · 产出初稿', draft);

      const finalAnswer = await runReviewer(draft);
      trace.push('final', 'Reviewer · 审查定稿', finalAnswer);

      return { reply: finalAnswer, trace: trace.snapshot() };
    },

    reset() {},
  };
}
